import {
  KoraProjectStatus,
  KoraReviewPhase,
  KoraReviewStatus,
} from "@alliance/common/kora";
import { R, type Result } from "@alliance/common/result";
import { Injectable, Logger } from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { DataSource, type EntityManager, IsNull, Not } from "typeorm";
import type {
  KoraLoadedAssignment,
  KoraReviewState,
} from "./dto/kora-review.dto";
import { KoraAssignmentTranscript } from "./entities/kora-assignment-transcript.entity";
import { KoraAssignment } from "./entities/kora-assignment.entity";
import { KoraReviewer } from "./entities/kora-reviewer.entity";
import { KoraTranscript } from "./entities/kora-transcript.entity";
import { recordActiveTime } from "./kora-active-time";
import {
  emitActionReviewed,
  finishAssignment,
  stopAssignment,
} from "./kora-completion";
import { currentExport } from "./kora-export-upgrade";
import { type KoraHome, koraHome } from "./kora-home";
import {
  koraMemberCanReviewMore,
  koraOffer,
  koraProgress,
} from "./kora-home-queries";
import { openAssignment } from "./kora-open-assignment";
import {
  bindNext,
  budgetSeconds,
  candidates,
  earliestClose,
  heldRows,
  inAssignment,
  loadedTranscript,
  newestOpenBatch,
} from "./kora-pool";
import { KoraProjectService } from "./kora-project.service";
import {
  type KoraSaved,
  KoraSaveError,
  type KoraSaveRefusal,
  saveExport,
} from "./kora-review-save";
import { actionWrapUpAsks } from "./kora-wrap-up";

export type KoraIdentity = { userId: number } | { participantId: string };

/** A member's first review comes from a Kora review action, which `forAction` starts; only after one can they review more. */
const isMember = (identity: KoraIdentity) => "userId" in identity;

export enum KoraStopError {
  NotFound = "not_found",
  /** An action's assignment ends when its budget is reviewed, not on request. */
  Budgeted = "budgeted",
}

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null;

@Injectable()
export class KoraReviewService {
  private readonly logger = new Logger(KoraReviewService.name);

  constructor(
    private readonly dataSource: DataSource,
    private readonly projectService: KoraProjectService,
    private readonly events: EventEmitter2,
  ) {}

  async state(identity: KoraIdentity): Promise<KoraReviewState> {
    const reviewer = await this.reviewerFor(identity);
    const status = (await this.projectService.project()).status;
    return this.dataSource.transaction(async (manager) => {
      await lockReviewer(manager, reviewer.id);
      const unfinished = await this.unfinished(manager, reviewer.id);
      if (unfinished) return this.reviewing(manager, reviewer, unfinished);
      if (isMember(identity)) {
        return this.summary(manager, reviewer, KoraReviewPhase.NoneLeft);
      }
      if (await this.hasCompleted(manager, reviewer.id)) {
        return this.summary(manager, reviewer, KoraReviewPhase.Finished);
      }
      if (status !== KoraProjectStatus.Active) {
        return this.summary(manager, reviewer, KoraReviewPhase.NotActive);
      }
      return this.assign(manager, { reviewer });
    });
  }

  /** Starts another assignment once none is open, for a member only once they have finished one. */
  async more(identity: KoraIdentity): Promise<KoraReviewState> {
    const reviewer = await this.reviewerFor(identity);
    const status = (await this.projectService.project()).status;
    return this.dataSource.transaction(async (manager) => {
      await lockReviewer(manager, reviewer.id);
      const unfinished = await this.unfinished(manager, reviewer.id);
      if (unfinished) return this.reviewing(manager, reviewer, unfinished);
      if (
        status !== KoraProjectStatus.Active ||
        (isMember(identity) && !(await this.hasCompleted(manager, reviewer.id)))
      ) {
        return this.summary(manager, reviewer, KoraReviewPhase.NoneLeft);
      }
      return this.assign(manager, { reviewer });
    });
  }

  /**
   * The member's assignment for a Kora review action, starting it on the first
   * visit. `NoneLeft` means there is nothing for them to review for it.
   */
  async forAction(params: {
    userId: number;
    actionId: number;
  }): Promise<KoraReviewState> {
    const reviewer = await this.reviewerFor({ userId: params.userId });
    const status = (await this.projectService.project()).status;
    return this.dataSource.transaction(async (manager) => {
      await lockReviewer(manager, reviewer.id);
      const assignment = await manager.findOneBy(KoraAssignment, {
        reviewerId: reviewer.id,
        actionId: params.actionId,
      });
      if (assignment?.completedAt) {
        const held = inAssignment(await heldRows(manager, assignment.id));
        return this.summary(
          manager,
          reviewer,
          held.length > 0 ? KoraReviewPhase.Finished : KoraReviewPhase.NoneLeft,
        );
      }
      const closed =
        assignment?.closesAt != null && assignment.closesAt <= new Date();
      if (assignment && !closed) {
        return this.reviewing(manager, reviewer, assignment);
      }
      if (assignment) {
        // Unlinked so the action can start a new one; it no longer completes the action.
        await manager.update(
          KoraAssignment,
          { id: assignment.id },
          { actionId: null },
        );
      }
      if (status !== KoraProjectStatus.Active) {
        return this.summary(manager, reviewer, KoraReviewPhase.NoneLeft);
      }
      return this.assign(manager, {
        reviewer,
        action: {
          id: params.actionId,
          activeSeconds: assignment?.activeSeconds ?? 0,
        },
      });
    });
  }

  /**
   * Whether the member has an unfinished review for the action that opening it
   * would resume, and whether `more` would give them something to review.
   */
  async progressForAction(params: {
    userId: number;
    actionId: number;
  }): Promise<{ started: boolean; moreAvailable: boolean }> {
    const manager = this.dataSource.manager;
    // A read, so a member who never reviewed gets no reviewer row from it.
    const reviewer = await manager.findOneBy(KoraReviewer, {
      userId: params.userId,
    });
    if (!reviewer) return { started: false, moreAvailable: false };
    const status = (await this.projectService.project()).status;
    const started = await manager.existsBy(
      KoraAssignment,
      openAssignment({ actionId: params.actionId, reviewerId: reviewer.id }),
    );
    const moreAvailable =
      status === KoraProjectStatus.Active &&
      (await koraMemberCanReviewMore(manager, reviewer.id));
    return { started, moreAvailable };
  }

  /** Adds the client's report of active review time, capped by the time since its last report. */
  async reportActiveTime(params: {
    identity: KoraIdentity;
    assignmentId: string;
    seconds: number;
  }): Promise<Result<void, KoraSaveError.NotFound>> {
    const reviewer = await this.reviewerFor(params.identity);
    return this.dataSource.transaction(async (manager) => {
      await lockReviewer(manager, reviewer.id);
      const assignment = await manager.findOneBy(KoraAssignment, {
        id: params.assignmentId,
        reviewerId: reviewer.id,
      });
      if (!assignment) return R.failure(KoraSaveError.NotFound);
      await recordActiveTime(manager, { assignment, seconds: params.seconds });
      return R.success(undefined);
    });
  }

  async home(identity: KoraIdentity): Promise<KoraHome> {
    const reviewer = await this.reviewerFor(identity);
    const manager = this.dataSource.manager;
    const status = (await this.projectService.project()).status;
    const assignments = await koraProgress(manager, reviewer.id);
    const offer =
      status === KoraProjectStatus.Active && !isMember(identity)
        ? await koraOffer(manager, {
            reviewerId: reviewer.id,
            extra: await this.hasCompleted(manager, reviewer.id),
          })
        : null;
    return koraHome({ now: new Date(), assignments, offer });
  }

  async save(params: {
    identity: KoraIdentity;
    assignmentId: string;
    exported: Record<string, unknown>;
  }): Promise<Result<KoraSaved, KoraSaveRefusal>> {
    const reviewer = await this.reviewerFor(params.identity);
    return this.dataSource.transaction(async (manager) => {
      await lockReviewer(manager, reviewer.id);
      const assignment = await manager.findOneBy(KoraAssignment, {
        id: params.assignmentId,
        reviewerId: reviewer.id,
      });
      if (!assignment) {
        return R.failure<KoraSaveRefusal>({ error: KoraSaveError.NotFound });
      }
      return saveExport(manager, {
        reviewer,
        assignment,
        exported: params.exported,
        logger: this.logger,
      });
    });
  }

  /**
   * Gives the reviewer their next transcript in the assignment, or null once
   * it is full or nothing is left to give, which finishes it.
   */
  async next(params: {
    identity: KoraIdentity;
    assignmentId: string;
  }): Promise<Result<KoraTranscript | null, KoraSaveError.NotFound>> {
    const reviewer = await this.reviewerFor(params.identity);
    const outcome = await this.dataSource.transaction(async (manager) => {
      await lockReviewer(manager, reviewer.id);
      const assignment = await manager.findOneBy(KoraAssignment, {
        id: params.assignmentId,
        reviewerId: reviewer.id,
      });
      if (!assignment) return null;
      if (assignment.completedAt) return { transcript: null, completion: null };
      const transcript = await bindNext(manager, assignment);
      const completion = transcript
        ? null
        : await finishAssignment(manager, { assignment, reviewer });
      return { transcript, completion };
    });
    if (!outcome) return R.failure(KoraSaveError.NotFound);
    if (outcome.completion) emitActionReviewed(this.events, outcome.completion);
    return R.success(outcome.transcript);
  }

  /**
   * Ends an assignment without a budget at the reviewer's request, releasing
   * its pending transcript.
   */
  async stop(params: {
    identity: KoraIdentity;
    assignmentId: string;
  }): Promise<Result<void, KoraStopError>> {
    const reviewer = await this.reviewerFor(params.identity);
    return this.dataSource.transaction(async (manager) => {
      await lockReviewer(manager, reviewer.id);
      const assignment = await manager.findOneBy(KoraAssignment, {
        id: params.assignmentId,
        reviewerId: reviewer.id,
      });
      if (!assignment) return R.failure(KoraStopError.NotFound);
      if (budgetSeconds(assignment) !== null) {
        return R.failure(KoraStopError.Budgeted);
      }
      if (!assignment.completedAt) {
        await stopAssignment(manager, { assignment, reviewer });
      }
      return R.success(undefined);
    });
  }

  private async reviewerFor(identity: KoraIdentity): Promise<KoraReviewer> {
    const manager = this.dataSource.manager;
    await manager
      .createQueryBuilder()
      .insert()
      .into(KoraReviewer)
      // A copy, because the insert writes the generated columns back into it.
      .values({ ...identity })
      .orIgnore()
      .execute();
    return manager.findOneByOrFail(KoraReviewer, identity);
  }

  private unfinished(manager: EntityManager, reviewerId: string) {
    return manager.findOne(KoraAssignment, {
      where: openAssignment({ reviewerId }),
      order: { createdAt: "DESC" },
    });
  }

  private hasCompleted(manager: EntityManager, reviewerId: string) {
    return manager.existsBy(KoraAssignment, {
      reviewerId,
      completedAt: Not(IsNull()),
    });
  }

  private async summary(
    manager: EntityManager,
    reviewer: KoraReviewer,
    phase: KoraReviewPhase,
  ): Promise<KoraReviewState> {
    const reviewed = await this.hasCompleted(manager, reviewer.id);
    const extraReviews = await manager
      .createQueryBuilder(KoraAssignmentTranscript, "at")
      .innerJoin(KoraAssignment, "a", `a.id = at."assignmentId"`)
      .where(
        `a."reviewerId" = :reviewerId AND a.extra AND a."deletedAt" IS NULL`,
        {
          reviewerId: reviewer.id,
        },
      )
      .andWhere("at.status = :done", { done: KoraReviewStatus.Done })
      .getCount();
    return {
      phase,
      reviewerId: reviewer.id,
      collectProfile: reviewer.profileAnsweredAt === null,
      optOutCategories: reviewer.optOutCategories,
      reviewed,
      extraReviews,
      assignment: null,
    };
  }

  private async reviewing(
    manager: EntityManager,
    reviewer: KoraReviewer,
    assignment: KoraAssignment,
  ): Promise<KoraReviewState> {
    await bindNext(manager, assignment);
    const held = await heldRows(manager, assignment.id);
    if (inAssignment(held).length === 0) {
      await finishAssignment(manager, { assignment, reviewer });
      return this.summary(manager, reviewer, KoraReviewPhase.NoneLeft);
    }
    const loaded: KoraLoadedAssignment = {
      id: assignment.id,
      extra: assignment.extra,
      collectExitSurvey:
        !assignment.extra &&
        !(
          assignment.actionId !== null &&
          (await actionWrapUpAsks(manager, assignment.actionId))
        ),
      budgetSeconds: budgetSeconds(assignment),
      transcripts: held.map(loadedTranscript),
      savedExport: asRecord(currentExport(assignment.export)),
    };
    return {
      ...(await this.summary(manager, reviewer, KoraReviewPhase.Reviewing)),
      assignment: loaded,
    };
  }

  /** `action` carries active time over from the action's earlier, closed assignment. */
  private async assign(
    manager: EntityManager,
    params: {
      reviewer: KoraReviewer;
      action?: { id: number; activeSeconds: number };
    },
  ): Promise<KoraReviewState> {
    const { reviewer, action } = params;
    const newest = await newestOpenBatch(manager);
    const extra = !action && (await this.hasCompleted(manager, reviewer.id));
    const available = newest
      ? await candidates(manager, { reviewerId: reviewer.id, extra })
      : [];
    if (!newest || available.length === 0) {
      return this.summary(manager, reviewer, KoraReviewPhase.NoneLeft);
    }
    const assignment = await manager.save(KoraAssignment, {
      reviewerId: reviewer.id,
      extra,
      actionId: action?.id ?? null,
      activeSeconds: action?.activeSeconds ?? 0,
      schemaBatchId: newest.id,
      export: null,
      lastActivityAt: new Date(),
      closesAt: earliestClose(available),
      completedAt: null,
    });
    return this.reviewing(manager, reviewer, assignment);
  }
}

async function lockReviewer(
  manager: EntityManager,
  reviewerId: string,
): Promise<void> {
  await manager.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
    `kora-reviewer:${reviewerId}`,
  ]);
}

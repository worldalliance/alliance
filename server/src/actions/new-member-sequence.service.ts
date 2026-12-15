import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import type { User } from "src/user/entities/user.entity";
import {
  ActionAssignment,
  computeActionAssignment,
} from "src/utils/action-user";
import { In, type EntityManager, type Repository } from "typeorm";
import { TERMINAL_ACTIVITY_TYPES } from "./action-activity-status";
import { CohortDecisionService } from "./cohort-decision.service";
import type { CohortResolutionSession } from "./cohort-resolution-session";
import { ActionActivity } from "./entities/action-activity.entity";
import {
  Action,
  ActionAvailability,
  parseAction,
} from "./entities/action.entity";
import {
  NEW_MEMBER_SEQUENCE_ID,
  NewMemberSequence,
} from "./entities/new-member-sequence.entity";
import {
  currentSequenceActionId,
  firstSigning,
  sequencePicks,
  type SequencePicks,
} from "./new-member-sequence";
import type { ViewerSequence } from "./user-action-status";
import { ViewerCohortService } from "./viewer-cohort.service";

@Injectable()
export class NewMemberSequenceService {
  constructor(
    @InjectRepository(NewMemberSequence)
    private readonly sequenceRepository: Repository<NewMemberSequence>,
    @InjectRepository(Action)
    private readonly actionRepository: Repository<Action>,
    @InjectRepository(ActionActivity)
    private readonly actionActivityRepository: Repository<ActionActivity>,
    private readonly cohortDecisionService: CohortDecisionService,
    private readonly viewerCohort: ViewerCohortService,
  ) {}

  async find(): Promise<NewMemberSequence> {
    return (
      (await this.sequenceRepository.findOne({
        where: { id: NEW_MEMBER_SEQUENCE_ID },
        relations: { firstAction: true, secondAction: true },
      })) ??
      this.sequenceRepository.create({
        id: NEW_MEMBER_SEQUENCE_ID,
        firstActionId: null,
        secondActionId: null,
        firstAction: null,
        secondAction: null,
        firstConfiguredAt: null,
      })
    );
  }

  async findPicks(): Promise<SequencePicks | null> {
    return sequencePicks(
      await this.sequenceRepository.findOneBy({ id: NEW_MEMBER_SEQUENCE_ID }),
    );
  }

  /**
   * The viewer's place in the sequence, or null unless they are on it and
   * their current sequence task is assigned to them, so a member is never
   * held to a task they can't see. `user` needs its contract events and tags.
   */
  async findViewerSequence(params: {
    user: User;
    session: CohortResolutionSession;
    now: Date;
  }): Promise<ViewerSequence | null> {
    const { user, session, now } = params;
    const picks = await this.findPicks();
    const signed = firstSigning(user);
    if (!picks || !signed || signed < picks.firstConfiguredAt) {
      return null;
    }
    const done = await this.actionActivityRepository.find({
      select: { id: true, actionId: true, createdAt: true },
      where: {
        userId: user.id,
        actionId: In(picks.actionIds),
        type: In(TERMINAL_ACTIVITY_TYPES),
      },
    });
    const currentActionId = currentSequenceActionId({
      picks,
      user,
      doneAt: (actionId) =>
        done
          .filter((activity) => activity.actionId === actionId)
          .reduce<Date | null>(
            (earliest, { createdAt }) =>
              !earliest || createdAt < earliest ? createdAt : earliest,
            null,
          ),
      at: now,
    });
    if (currentActionId === null) {
      return null;
    }
    const action = parseAction(
      await this.actionRepository.findOneOrFail({
        where: { id: currentActionId },
        relations: { events: true },
      }),
    );
    const undecidedActionIds =
      await this.cohortDecisionService.reconcileForUser({
        user,
        actions: [action],
        now,
      });
    const cohort = await this.viewerCohort.compute({
      action,
      user,
      session,
      now,
      undecidedActionIds,
    });
    const assignment = computeActionAssignment({
      action,
      user,
      inCohort: cohort.admitted,
      dismissed: false,
      now,
    });
    return assignment === ActionAssignment.Required
      ? { actionIds: picks.actionIds, currentActionId }
      : null;
  }

  /**
   * Sets the picks. Each must be a live always-on action; the first time both
   * are set starts the sequence for members who sign from then on.
   */
  async update(params: {
    firstActionId: number | null;
    secondActionId: number | null;
    now: Date;
  }): Promise<NewMemberSequence> {
    const { firstActionId, secondActionId, now } = params;
    if (firstActionId !== null && firstActionId === secondActionId) {
      throw new BadRequestException("Pick two different tasks");
    }
    await this.sequenceRepository.manager.transaction(async (em) => {
      for (const id of [firstActionId, secondActionId]) {
        if (id !== null) await assertPickable(em, id);
      }
      const stored = await em.findOne(NewMemberSequence, {
        where: { id: NEW_MEMBER_SEQUENCE_ID },
        lock: { mode: "pessimistic_write" },
      });
      await em.save(NewMemberSequence, {
        id: NEW_MEMBER_SEQUENCE_ID,
        firstActionId,
        secondActionId,
        firstConfiguredAt:
          stored?.firstConfiguredAt ??
          (firstActionId !== null && secondActionId !== null ? now : null),
      });
    });
    return this.find();
  }
}

/** Locks the action against an availability change until the transaction ends. */
async function assertPickable(em: EntityManager, actionId: number) {
  const action = await em.findOne(Action, {
    where: { id: actionId },
    lock: { mode: "pessimistic_write" },
  });
  if (!action) {
    throw new BadRequestException(`Task ${actionId} is no longer here`);
  }
  if (action.availability !== ActionAvailability.AlwaysOn) {
    throw new BadRequestException(
      `"${action.name}" isn't always-on, so it can't be a new member's first task`,
    );
  }
}

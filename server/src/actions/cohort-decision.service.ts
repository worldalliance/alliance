/* alliance/max-lines 650 -- baseline: past the limit when the ratchet was adopted, not judged one unit */
import { R, type Result } from "@alliance/common/result";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { countBy, partition } from "es-toolkit";
import { assertLeaseHeld } from "src/leases/cron-lease";
import { User } from "src/user/entities/user.entity";
import { UserService } from "src/user/user.service";
import { In, type Repository } from "typeorm";
import {
  admissionReason,
  belongsToBackfill,
  CohortEnrollmentState,
  computeCohortEnrollment,
  decisionReadActionIds,
  findReadClosedEnrollments,
  heldContractDuringWindow,
  isCohortAdmissible,
  isInCatchUp,
  isSettled,
  openEnrollments,
  orderByDecisionReads,
  readsDecisionsOf,
  type CohortEnrollment,
} from "./cohort-decision";
import { CohortDecisionStore, type DecisionRow } from "./cohort-decision.store";
import { logCohortPathDisagreements } from "./cohort-path-disagreements";
import { CohortResolutionSession } from "./cohort-resolution-session";
import { CohortResolverService } from "./cohort-resolver.service";
import { ruleCohort, type DecidingCohort } from "./deciding-cohort";
import { DecidingCohortService } from "./deciding-cohort.service";
import {
  Action,
  parseAction,
  type ParsedAction,
} from "./entities/action.entity";
import { CohortDecisionReason } from "./entities/cohort-decision-reason";
import { PrerequisiteProgressService } from "./prerequisite-progress.service";
import { SingleMemberCohortService } from "./single-member-cohort.service";
import { UnreadableCohortError } from "./unreadable-cohort";

@Injectable()
export class CohortDecisionService {
  private readonly logger = new Logger(CohortDecisionService.name);

  constructor(
    @InjectRepository(Action)
    private readonly actionRepository: Repository<Action>,
    private readonly store: CohortDecisionStore,
    private readonly cohortResolverService: CohortResolverService,
    private readonly userService: UserService,
    private readonly prerequisiteProgressService: PrerequisiteProgressService,
    private readonly singleMemberCohortService: SingleMemberCohortService,
    private readonly decidingCohort: DecidingCohortService,
  ) {}

  /**
   * Launch processing, catch-up, and backfill: decide every admissible,
   * undecided member of every enrolling action, and every member who held a
   * contract during the window of a closed action launched before the
   * resolver's first decision. Closed actions in catch-up go first, so open
   * ones read their decisions instead of their live cohorts. The open and
   * backfill phases share one session, so their actions see the same
   * profile, tag, and answer snapshot; each closed action in catch-up takes
   * its own over the same users. A
   * failing action is logged and skipped so it cannot hold back the others.
   */
  async resolveAll(now: Date): Promise<void> {
    const actions = await this.findResolvableActions(now);
    const closed = actions.flatMap(({ action, enrollment }) => {
      switch (enrollment.state) {
        case CohortEnrollmentState.Closed:
          return [{ action, enrollment }];
        case CohortEnrollmentState.Open:
        case CohortEnrollmentState.NotStarted:
          return [];
        default:
          throw new Error(
            `unknown enrollment state: ${enrollment satisfies never}`,
          );
      }
    });
    const [backfill] = await this.partitionBackfill(closed);
    const backfillIds = new Set(backfill.map(({ action }) => action.id));
    const catchUp = actions.filter(
      ({ action, enrollment }) =>
        !backfillIds.has(action.id) && isInCatchUp(enrollment, now),
    );
    if (backfill.length === 0 && catchUp.length === 0) return;

    const decidedByAction = await this.store.findDecidedUserIds(
      catchUp.map(({ action }) => action.id),
    );
    const session = new CohortResolutionSession();
    const users = await this.cohortResolverService.primeActiveUsers(
      session,
      () => this.userService.findActiveUsersForRoster(),
    );

    const settledUsers = users.filter((user) => isSettled(user, now));
    const [closedCatchUp, openCatchUp] = partition(
      catchUp,
      ({ enrollment }) => enrollment.state === CohortEnrollmentState.Closed,
    );
    // The open phase's session has read no closed action's decisions yet.
    const failedClosed = await this.decideClosedInOrder({
      closed: orderByDecisionReads(closedCatchUp),
      users: settledUsers,
      population: users,
      decidedByAction,
      now,
    });

    // Ordinary decisions first, so a backfill cannot delay this pass's
    // launches. It still holds the lease, so later passes skip until it ends.
    const work = [
      ...openCatchUp.map(({ action, enrollment }) => {
        const decided = decidedByAction.get(action.id) ?? new Set<number>();
        return {
          action,
          resolve: () =>
            this.resolveAction({
              action,
              enrollment,
              users: settledUsers.filter((user) => !decided.has(user.id)),
              session,
              now,
            }),
        };
      }),
      ...backfill.map(({ action, enrollment }) => ({
        action,
        resolve: () =>
          this.resolveBackfill({
            action,
            enrollment,
            users,
            settled: new Set(settledUsers),
            session,
            now,
          }),
      })),
    ];
    for (const { action, resolve } of work) {
      if (this.readFailure(action, failedClosed)) continue;
      await this.tryDecide(action, resolve);
    }
  }

  private async tryDecide(
    action: ParsedAction,
    resolve: () => Promise<DecisionRow[]>,
  ): Promise<Result<void>> {
    assertLeaseHeld();
    const result = await R.fromPromiseFn(async () =>
      this.store.insert(await resolve()),
    );
    if (R.isFailure(result))
      this.logFailure(`action ${action.id}`, result.error);
    return result;
  }

  /** The hourly check reports unreadable cohorts, which every pass and read would log again. */
  private logFailure(subject: string, error: Error): void {
    if (error instanceof UnreadableCohortError) return;
    this.logger.error(`Failed to decide cohort for ${subject}`, error);
  }

  /**
   * Decides `users` on each closed action in order, each with a fresh session
   * over `population`: a session never invalidates, and actions that read
   * each other cache each other's decisions before either is written.
   * Returns the error of each that failed or read one that failed, by id.
   */
  private async decideClosedInOrder(params: {
    closed: Array<{ action: ParsedAction; enrollment: CohortEnrollment }>;
    users: User[];
    population: User[];
    decidedByAction: Map<number, Set<number>>;
    now: Date;
  }): Promise<Map<number, Error>> {
    const { closed, users, population, decidedByAction, now } = params;
    const failed = new Map<number, Error>();
    for (const { action, enrollment } of closed) {
      const readError = this.readFailure(action, failed);
      if (readError) {
        failed.set(action.id, readError);
        continue;
      }
      const decided = decidedByAction.get(action.id) ?? new Set<number>();
      const result = await this.tryDecide(action, async () =>
        this.resolveAction({
          action,
          enrollment,
          users: users.filter((user) => !decided.has(user.id)),
          session: await this.sessionFor(population),
          now,
        }),
      );
      if (R.isFailure(result)) failed.set(action.id, result.error);
    }
    return failed;
  }

  /**
   * The failure of a closed action this one reads. Deciding it now would keep
   * a reading of that live cohort, so it waits for a later pass or read.
   */
  private readFailure(
    action: ParsedAction,
    failedClosed: ReadonlyMap<number, Error>,
  ): Error | undefined {
    const errors = decisionReadActionIds(action.cohortExpression).flatMap(
      (id) => failedClosed.get(id) ?? [],
    );
    const logged = errors.find((e) => !(e instanceof UnreadableCohortError));
    if (logged) {
      this.logger.warn(
        `Skipped deciding cohort for action ${action.id}: it reads an action that failed`,
      );
    }
    return logged ?? errors[0];
  }

  /** Splits closed actions into those the pass backfills and the rest. */
  private async partitionBackfill<
    T extends { action: ParsedAction; enrollment: { start: Date } },
  >(closed: T[]): Promise<[T[], T[]]> {
    const [withDecisions, cutover] = await Promise.all([
      this.store.findActionIdsWithDecisions(
        closed.map(({ action }) => action.id),
      ),
      this.store.findCutover(),
    ]);
    return partition(closed, ({ action, enrollment }) =>
      belongsToBackfill({
        enrollment,
        hasDecisions: withDecisions.has(action.id),
        cutover,
      }),
    );
  }

  /**
   * Members admissible at `at` and ready, with the cohort deciding them;
   * `undefined` when none is pending or the cohort decides nobody.
   */
  private async pendingCohort(params: {
    action: ParsedAction;
    users: User[];
    at: Date;
    session: CohortResolutionSession;
    now: Date;
  }): Promise<{ pending: User[]; cohort: DecidingCohort } | undefined> {
    const { action, users, at, session, now } = params;
    const admissible = users.filter((user) =>
      isCohortAdmissible({ action, user, at }),
    );
    if (admissible.length === 0) return undefined;
    const pending = await this.prerequisiteProgressService.filterReady({
      action,
      users: admissible,
      session,
      now,
    });
    if (pending.length === 0) return undefined;
    const cohort = await this.decidingCohort.cohortFor({
      action,
      users: pending,
      session,
    });
    return cohort && { pending, cohort };
  }

  private async resolveAction(params: {
    action: ParsedAction;
    enrollment: CohortEnrollment;
    users: User[];
    session: CohortResolutionSession;
    now: Date;
  }): Promise<DecisionRow[]> {
    const { action, enrollment, users, session, now } = params;
    switch (enrollment.state) {
      case CohortEnrollmentState.Open: {
        const found = await this.pendingCohort({
          action,
          users,
          at: now,
          session,
          now,
        });
        if (found === undefined) return [];
        const { pending, cohort } = found;
        return this.decide({
          action,
          users: pending.filter(cohort.decides),
          cohort,
          reason: (user) =>
            admissionReason({ action, user, start: enrollment.start }),
          now,
        });
      }
      case CohortEnrollmentState.Closed: {
        const found = await this.pendingCohort({
          action,
          users,
          at: enrollment.deadline,
          session,
          now,
        });
        if (found === undefined) return [];
        const { pending, cohort } = found;
        const deciding = pending.filter(cohort.decides);
        // Only a member held to the whole window of work required of them
        // could miss it. Anyone else was only ever optional, so deciding them
        // late creates no missed obligation.
        const obligated = (user: User) =>
          cohort.required(user) &&
          user.hasActiveContractInFullRange({
            startDate: enrollment.start,
            endDate: enrollment.deadline,
          });
        await this.warnAboutLateDecisions({
          action,
          users: deciding.filter(obligated),
          deadline: enrollment.deadline,
        });
        return this.decide({
          action,
          users: deciding,
          cohort: {
            ...cohort,
            included: (user) => !obligated(user) && cohort.included(user),
          },
          reason: (user) =>
            obligated(user)
              ? CohortDecisionReason.ResolvedAfterDeadline
              : admissionReason({ action, user, start: enrollment.start }),
          now,
        });
      }
      case CohortEnrollmentState.NotStarted:
        return [];
      default:
        throw new Error(
          `unknown enrollment state: ${enrollment satisfies never}`,
        );
    }
  }

  /**
   * Warns about obligated members decided after the deadline though they were
   * ready before it, which the passes should have reached while the action was
   * open. A member whose prerequisite shares the deadline becomes ready only
   * as it passes, so deciding them then is expected.
   */
  private async warnAboutLateDecisions(params: {
    action: ParsedAction;
    users: User[];
    deadline: Date;
  }): Promise<void> {
    const { action, users, deadline } = params;
    if (users.length === 0) return;
    const late = await this.prerequisiteProgressService.filterReadyBefore({
      action,
      users,
      before: deadline,
    });
    if (late.length > 0) {
      this.logger.warn(
        `decided ${late.length} member(s) of action ${action.id} after its deadline, though they were ready before it`,
      );
    }
  }

  /**
   * The members some pass would have admitted while the action was open,
   * those holding a contract at any point in its window, against the cohort
   * as it evaluates now.
   */
  private async resolveBackfill(params: {
    action: ParsedAction;
    enrollment: { start: Date; deadline: Date };
    users: User[];
    settled: Set<User>;
    session: CohortResolutionSession;
    now: Date;
  }): Promise<DecisionRow[]> {
    const { action, enrollment, users, settled, session, now } = params;
    const pending = users.filter((user) =>
      heldContractDuringWindow({
        user,
        start: enrollment.start,
        deadline: enrollment.deadline,
      }),
    );
    // Writing no rows keeps the action in the backfill, so skip evaluating its
    // cohort on every pass.
    if (pending.length === 0) return [];
    // No pass revisits a backfilled action, so wait out a recent signer's
    // request rather than decide the others without them.
    if (pending.some((user) => !settled.has(user))) return [];
    const cohort = await this.cohortResolverService.resolveCohortMemberIds(
      action.cohortExpression,
      session,
    );
    const rows = this.decide({
      action,
      users: pending,
      cohort: ruleCohort({ memberIds: cohort, optional: action.optional }),
      reason: () => CohortDecisionReason.Backfill,
      now,
    });
    await logCohortPathDisagreements({
      action,
      rows,
      session,
      userService: this.userService,
      singleMemberCohortService: this.singleMemberCohortService,
      logger: this.logger,
    });
    return rows;
  }

  /**
   * The pass's catch-up for one open action, for a one-shot reader that
   * cannot wait for the next pass. Unlike the pass it throws on failure, so
   * the reader fails rather than read an undecided cohort as empty.
   */
  async decideOpenAction(action: ParsedAction, now: Date): Promise<void> {
    const enrollment = computeCohortEnrollment(action, now);
    if (action.publicOnly || enrollment.state !== CohortEnrollmentState.Open) {
      return;
    }
    const session = new CohortResolutionSession();
    const [users, decidedByAction] = await Promise.all([
      this.cohortResolverService.primeActiveUsers(session, () =>
        this.userService.findActiveUsersForRoster(),
      ),
      this.store.findDecidedUserIds([action.id]),
    ]);
    const decided = decidedByAction.get(action.id) ?? new Set<number>();
    const settled = users.filter((user) => isSettled(user, now));
    const failed = await this.decideReadClosedActions({
      actions: [action],
      users: settled,
      now,
    });
    if (readsDecisionsOf(action.cohortExpression, failed)) {
      throw new Error(
        `Failed to decide the closed actions action ${action.id} reads`,
      );
    }
    await this.store.insert(
      await this.resolveAction({
        action,
        enrollment,
        users: settled.filter((user) => !decided.has(user.id)),
        session,
        now,
      }),
    );
  }

  /**
   * Decides `users` on the closed actions whose decisions `actions` read,
   * directly or through each other, before `actions` are decided. Until a
   * member is decided on a closed action, readers take its live cohort, which
   * counts a member whose prerequisite resolved only as it closed, and a
   * decision made now would keep that reading. Actions the pass would
   * backfill are left to it. Returns what `decideClosedInOrder` does.
   */
  private async decideReadClosedActions(params: {
    actions: ParsedAction[];
    users: User[];
    now: Date;
  }): Promise<Map<number, Error>> {
    const { actions, users, now } = params;
    if (users.length === 0) return new Map();
    const closed = await findReadClosedEnrollments({
      actions,
      load: async (ids) =>
        (
          await this.actionRepository.find({
            where: { id: In(ids), publicOnly: false },
            relations: { events: true },
          })
        ).map(parseAction),
      now,
    });
    const admissible = closed.filter(({ action, enrollment }) =>
      users.some((user) =>
        isCohortAdmissible({ action, user, at: enrollment.deadline }),
      ),
    );
    if (admissible.length === 0) return new Map();
    const decidedByAction = await this.store.findDecidedUserIds(
      admissible.map(({ action }) => action.id),
      users.length === 1 ? users[0].id : undefined,
    );
    const pending = new Set(
      admissible.filter(({ action }) => {
        const decided = decidedByAction.get(action.id);
        return users.some((user) => !decided?.has(user.id));
      }),
    );
    if (pending.size === 0) return new Map();
    // Like resolveAll, orders without the actions the pass backfills, so both
    // break a read cycle at the same action.
    const [, notBackfilled] = await this.partitionBackfill(closed);
    return this.decideClosedInOrder({
      closed: orderByDecisionReads(notBackfilled).filter((item) =>
        pending.has(item),
      ),
      users,
      population: users,
      decidedByAction,
      now,
    });
  }

  private async sessionFor(users: User[]): Promise<CohortResolutionSession> {
    const session = new CohortResolutionSession();
    await this.cohortResolverService.primeActiveUsers(session, () =>
      Promise.resolve(users),
    );
    return session;
  }

  /** Decide a member who just became admissible by signing. */
  async resolveForUser(userId: number, now: Date): Promise<void> {
    const [actions, user] = await Promise.all([
      this.findResolvableActions(now),
      this.userService.findOneOrFail(userId, {
        contractEvents: true,
        awayRanges: true,
      }),
    ]);
    await this.decideForUser({
      user,
      actions: actions.map(({ action }) => action),
      now,
    });
  }

  /**
   * Decide the member's undecided open actions before they read their tasks,
   * so a pass that has not reached them cannot hide an assignment. A recent
   * signer may be mid-submission, so the signing writer decides them instead.
   * Returns the actions to read from the live cohort: those it failed to
   * decide, and a recent signer's open actions without a decision yet.
   * `user` needs `contractEvents` and `awayRanges`, and `actions` their
   * events.
   */
  async reconcileForUser(params: {
    user: User;
    actions: ParsedAction[];
    now: Date;
  }): Promise<Set<number>> {
    const { user, actions, now } = params;
    const decidable = actions.filter((action) => !action.publicOnly);
    if (isSettled(user, now)) {
      return this.decideForUser({ user, actions: decidable, now });
    }
    const open = openEnrollments(decidable, now);
    const decided = await this.store.loadDecidedActionIds(user.id, open);
    return new Set(
      open
        .map(({ action }) => action.id)
        .filter((actionId) => !decided.has(actionId)),
    );
  }

  /**
   * A failing action is logged and skipped so it cannot hold back the
   * others, as is one reading a closed action that failed; returns the ids
   * of both.
   */
  private async decideForUser(params: {
    user: User;
    actions: ParsedAction[];
    now: Date;
  }): Promise<Set<number>> {
    const { user, actions, now } = params;
    const open = openEnrollments(actions, now);
    if (open.length === 0) return new Set();
    const decided = await this.store.loadDecidedActionIds(user.id, open);
    const undecided = open.filter(({ action }) => !decided.has(action.id));
    if (undecided.length === 0) return new Set();
    const admissible = undecided.filter(({ action }) =>
      isCohortAdmissible({ action, user, at: now }),
    );
    const failedClosed = await this.decideReadClosedActions({
      actions: admissible.map(({ action }) => action),
      users: [user],
      now,
    });
    const [blocked, decidable] = partition(
      admissible,
      ({ action }) => this.readFailure(action, failedClosed) !== undefined,
    );
    // The pass's population evaluator, over a population of one, so both
    // writers apply the same cohort rules.
    const session = await this.sessionFor([user]);
    const rows: DecisionRow[] = [];
    const failed = new Set(blocked.map(({ action }) => action.id));
    for (const { action, enrollment } of decidable) {
      const result = await R.fromPromiseFn(() =>
        this.resolveAction({
          action,
          enrollment,
          users: [user],
          session,
          now,
        }),
      );
      if (R.isFailure(result)) {
        this.logFailure(`action ${action.id}, user ${user.id}`, result.error);
        failed.add(action.id);
        continue;
      }
      rows.push(...result.value);
    }
    await this.store.insert(rows);
    return failed;
  }

  private decide(params: {
    action: ParsedAction;
    users: User[];
    cohort: Pick<DecidingCohort, "included" | "optional">;
    reason: (user: User) => CohortDecisionReason;
    now: Date;
  }): DecisionRow[] {
    const { action, users, cohort, reason, now } = params;
    const rows = users.map((user) => ({
      actionId: action.id,
      userId: user.id,
      included: cohort.included(user),
      optional: cohort.optional(user),
      reason: reason(user),
      resolvedAt: now,
    }));
    for (const [rowReason, count] of Object.entries(
      countBy(rows, (row) => row.reason),
    )) {
      this.logger.log(
        `decided ${count} member(s) of action ${action.id} (${rowReason})`,
      );
    }
    return rows;
  }

  async findResolvableActions(
    now: Date,
  ): Promise<{ action: ParsedAction; enrollment: CohortEnrollment }[]> {
    const actions = await this.actionRepository.find({
      where: { publicOnly: false },
      relations: { events: true },
    });
    return actions.map(parseAction).map((action) => ({
      action,
      enrollment: computeCohortEnrollment(action, now),
    }));
  }

  async findActionsInCatchUp(
    now: Date,
  ): Promise<{ action: ParsedAction; enrollment: CohortEnrollment }[]> {
    return (await this.findResolvableActions(now)).filter(({ enrollment }) =>
      isInCatchUp(enrollment, now),
    );
  }
}

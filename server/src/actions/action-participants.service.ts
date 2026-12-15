import { ActionActivityType } from "@alliance/common/actionActivity";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { startComputation } from "src/datasources/computation";
import { ActionEventRecipientService } from "src/notifs/action-event-recipient.service";
import { User } from "src/user/entities/user.entity";
import { computeIsAwayDuringWindow } from "src/utils/action-user";
import { In, type Repository } from "typeorm";
import { UserService } from "../user/user.service";
import {
  findLatestTerminalActivities,
  TERMINAL_ACTIVITY_TYPES,
} from "./action-activity-status";
import { CohortAdmissionService } from "./cohort-admission.service";
import { readsSavedDecisions } from "./cohort-decision";
import { CohortResolutionSession } from "./cohort-resolution-session";
import {
  CohortResolverService,
  readsUndecidedLive,
  UndecidedMembers,
} from "./cohort-resolver.service";
import { ActionActivity } from "./entities/action-activity.entity";
import { ActionEvent } from "./entities/action-event.entity";
import {
  Action,
  parseAction,
  type ParsedAction,
} from "./entities/action.entity";
import { PrerequisiteProgressService } from "./prerequisite-progress.service";

/** Unique participants across each task's actions; every action of a task must be among `actions`. */
export function membersJoinedByTask(params: {
  actions: Pick<Action, "id" | "projectTaskId">[];
  participantIds: ReadonlyMap<number, number[]>;
}): { id: number; membersJoined: number }[] {
  const members = new Map<number, Set<number>>();
  for (const action of params.actions) {
    if (action.projectTaskId === null) continue;
    const set = members.get(action.projectTaskId) ?? new Set<number>();
    for (const id of params.participantIds.get(action.id) ?? []) set.add(id);
    members.set(action.projectTaskId, set);
  }
  return [...members].map(([id, set]) => ({ id, membersJoined: set.size }));
}

@Injectable()
export class ActionParticipantsService {
  constructor(
    @InjectRepository(Action)
    private readonly actionRepository: Repository<Action>,
    @InjectRepository(ActionActivity)
    private readonly actionActivityRepository: Repository<ActionActivity>,
    private readonly actionEventRecipientService: ActionEventRecipientService,
    private readonly prerequisiteProgressService: PrerequisiteProgressService,
    private readonly userService: UserService,
    private readonly cohortResolverService: CohortResolverService,
    private readonly cohortAdmissionService: CohortAdmissionService,
  ) {}

  async findParticipantIdsForActionById(
    actionId: number,
    params: { undecided?: UndecidedMembers } = {},
  ): Promise<number[]> {
    return this.findParticipantIdsForAction(
      await this.findParticipantAction(actionId),
      params,
    );
  }

  async findParticipantAction(actionId: number): Promise<ParsedAction> {
    return parseAction(
      await this.actionRepository.findOneOrFail({
        where: { id: actionId },
        relations: { events: true },
      }),
    );
  }

  async findParticipantIdsForAction(
    action: ParsedAction,
    params: { undecided?: UndecidedMembers } = {},
  ): Promise<number[]> {
    const result = await this.findParticipantIdsForActions([action], params);
    return result.get(action.id) ?? [];
  }

  /**
   * The "participants" of an action — source of the persisted
   * `Action.usersJoined` counter (which keeps its legacy wire/DB name for now).
   * The formula:
   *
   *   base recipients (assigned)
   *   − away at any point during the member-action window
   *   − everyone whose latest terminal activity is a withdrawal
   *   + everyone whose latest terminal activity is a completion
   *
   * i.e. "could this user have done it at all?"
   *
   * Batched: fetches the shared data in a handful of bulk queries instead of
   * per-action. Returns a map of actionId -> participant userIds. Without a
   * `session`, the users load as the roster projection.
   */
  async findParticipantIdsForActions(
    actions: ParsedAction[],
    params: {
      session?: CohortResolutionSession;
      undecided?: UndecidedMembers;
    } = {},
  ): Promise<Map<number, number[]>> {
    // Build entries for actions that have a MemberAction event
    const entries: Array<{ action: ParsedAction; event: ActionEvent }> = [];
    for (const action of actions) {
      const { event } = action.memberActionPhase;
      if (event) {
        entries.push({ action, event });
      }
    }

    if (entries.length === 0) {
      return new Map(actions.map((a) => [a.id, []]));
    }

    const actionIds = entries.map((e) => e.action.id);
    const session = params.session ?? new CohortResolutionSession();
    const now = new Date();
    const undecided = params.undecided ?? UndecidedMembers.Outside;
    const savedReaders = entries.flatMap(({ action }) =>
      readsSavedDecisions(action, now) ? [action] : [],
    );
    const readsLive = (action: ParsedAction) =>
      readsUndecidedLive({ action, now, undecided });
    await Promise.all([
      // The users never leave this method, and every predicate it runs reads
      // only what the roster projection loads.
      params.session
        ? undefined
        : this.cohortResolverService.primeActiveUsers(session, () =>
            this.userService.findActiveUsersForRoster(),
          ),
      this.cohortAdmissionService.prefetchAdmittedMemberIds(
        savedReaders.filter((a) => !readsLive(a)).map((a) => a.id),
        session,
      ),
      this.cohortAdmissionService.prefetchDecisionsForActions(
        savedReaders.filter(readsLive).map((a) => a.id),
        session,
      ),
    ]);

    // 1. Batched base users (1 user query, deduplicated cohorts)
    const baseUsersByAction =
      await this.actionEventRecipientService.findBaseUsersForEvents({
        entries: entries.map((e) => ({
          action: e.action,
          eventId: e.event.id,
        })),
        session,
        undecided,
      });

    // 2. One query: all completion + withdrawal activities for these actions
    const allActivities = await this.actionActivityRepository.find({
      where: {
        actionId: In(actionIds),
        type: In(TERMINAL_ACTIVITY_TYPES),
      },
      select: {
        id: true,
        actionId: true,
        userId: true,
        createdAt: true,
        type: true,
      },
    });
    const completionsByAction = new Map<number, number[]>();
    const withdrawalsByAction = new Map<number, Set<number>>();
    for (const act of findLatestTerminalActivities(allActivities)) {
      switch (act.type) {
        case ActionActivityType.USER_COMPLETED:
          if (!completionsByAction.has(act.actionId)) {
            completionsByAction.set(act.actionId, []);
          }
          completionsByAction.get(act.actionId)!.push(act.userId);
          break;
        case ActionActivityType.USER_WONT_COMPLETE:
          if (!withdrawalsByAction.has(act.actionId)) {
            withdrawalsByAction.set(act.actionId, new Set());
          }
          withdrawalsByAction.get(act.actionId)!.add(act.userId);
          break;
        default:
          throw new Error(
            `unknown terminal activity type: ${act.type satisfies never}`,
          );
      }
    }

    // 3. Per-action assembly
    const result = new Map<number, number[]>();
    for (const action of actions) {
      const baseUsers = baseUsersByAction.get(action.id);
      if (!baseUsers) {
        result.set(action.id, []);
        continue;
      }

      const notAwayDuringMemberActionPhase = baseUsers.filter(
        (user) => !computeIsAwayDuringWindow({ action, user }),
      );

      const withdrawals = withdrawalsByAction.get(action.id) ?? new Set();
      const completions = completionsByAction.get(action.id) ?? [];

      const notAwayUsersMinusWithdrawals =
        notAwayDuringMemberActionPhase.filter(
          (user) => !withdrawals.has(user.id),
        );
      const set = new Set([
        ...notAwayUsersMinusWithdrawals.map((user) => user.id),
        ...completions,
      ]);

      result.set(action.id, Array.from(set));
    }

    return result;
  }

  async findUsersCompletedForAction(actionId: number): Promise<number> {
    const completions = await this.prerequisiteProgressService.loadCompletions({
      actionId,
    });
    return completions.length;
  }

  async reloadUsersCompletedForAction(actionId: number): Promise<void> {
    const usersCompleted = await this.findUsersCompletedForAction(actionId);
    await this.actionRepository.update(actionId, { usersCompleted });
  }

  private startUsersJoinedComputation(): Promise<string> {
    return startComputation({
      manager: this.actionRepository.manager,
      table: "action",
      column: "usersJoinedComputation",
    });
  }

  private startMembersJoinedComputation(): Promise<string> {
    return startComputation({
      manager: this.actionRepository.manager,
      table: "project_task",
      column: "membersJoinedComputation",
    });
  }

  async reloadAllActionUsersJoined(): Promise<void> {
    const computation = await this.startUsersJoinedComputation();
    const taskComputation = await this.startMembersJoinedComputation();
    const actions = (
      await this.actionRepository.find({ relations: { events: true } })
    ).map(parseAction);
    const participantIds = await this.findParticipantIdsForActions(actions, {
      undecided: UndecidedMembers.LiveWhileOpen,
    });
    await this.publishUsersJoined({
      computation,
      counts: actions.map((action) => ({
        id: action.id,
        usersJoined: participantIds.get(action.id)?.length ?? 0,
      })),
    });
    await this.publishMembersJoined({
      computation: taskComputation,
      counts: membersJoinedByTask({ actions, participantIds }),
    });
  }

  async reloadUsersJoinedForAction(actionId: number): Promise<void> {
    const computation = await this.startUsersJoinedComputation();
    const taskComputation = await this.startMembersJoinedComputation();
    const action = await this.findParticipantAction(actionId);
    const variants =
      action.projectTaskId === null
        ? [action]
        : (
            await this.actionRepository.find({
              where: { projectTaskId: action.projectTaskId },
              relations: { events: true },
            })
          ).map(parseAction);
    const participantIds = await this.findParticipantIdsForActions(variants, {
      undecided: UndecidedMembers.LiveWhileOpen,
    });
    await this.publishUsersJoined({
      computation,
      counts: [
        {
          id: actionId,
          usersJoined: participantIds.get(actionId)?.length ?? 0,
        },
      ],
    });
    await this.publishMembersJoined({
      computation: taskComputation,
      counts: membersJoinedByTask({ actions: variants, participantIds }),
    });
  }

  /** Every count is written, changed or not, so it fences out older ones. */
  private async publishMembersJoined(params: {
    computation: string;
    counts: { id: number; membersJoined: number }[];
  }): Promise<void> {
    const { computation, counts } = params;
    if (counts.length === 0) return;
    await this.actionRepository.query(
      `UPDATE project_task
       SET "membersJoined" = counted."membersJoined",
         "membersJoinedComputation" = $3::bigint
       FROM unnest($1::int[], $2::int[]) AS counted(id, "membersJoined")
       WHERE project_task.id = counted.id
         AND project_task."membersJoinedComputation" < $3::bigint`,
      [
        counts.map((count) => count.id),
        counts.map((count) => count.membersJoined),
        computation,
      ],
    );
  }

  /** Every count is written, changed or not, so it fences out older ones. */
  private async publishUsersJoined(params: {
    computation: string;
    counts: { id: number; usersJoined: number }[];
  }): Promise<void> {
    const { computation, counts } = params;
    await this.actionRepository.query(
      `UPDATE action
       SET "usersJoined" = counted."usersJoined",
         "usersJoinedComputation" = $3::bigint
       FROM unnest($1::int[], $2::int[]) AS counted(id, "usersJoined")
       WHERE action.id = counted.id
         AND action."usersJoinedComputation" < $3::bigint`,
      [
        counts.map((count) => count.id),
        counts.map((count) => count.usersJoined),
        computation,
      ],
    );
  }

  async findIncompleteUsersForAction(actionId: number): Promise<User[]> {
    const joinedUserIds = await this.findParticipantIdsForActionById(actionId);

    const completions = await this.prerequisiteProgressService.loadCompletions({
      actionId,
    });
    const completedUserIds = new Set(completions.map((a) => a.userId));

    const incompleteUserIds = joinedUserIds.filter(
      (id) => !completedUserIds.has(id),
    );

    if (incompleteUserIds.length === 0) {
      return [];
    }

    return this.userService.findByIds(incompleteUserIds);
  }
}

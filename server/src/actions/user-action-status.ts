import {
  ActionActivityType,
  WithdrawalOption,
  withdrawalOptionFromFlags,
} from "@alliance/common/actionActivity";
import { hasMemberActionStarted } from "@alliance/common/actionEvent";
import type { User } from "src/user/entities/user.entity";
import {
  ActionAssignment,
  computeActionAssignment,
  computeContractSignedAfterOnboardingStart,
  computeIsAwayDuringWindow,
  computeMemberActionAwayStatus,
  hasMemberActionDeadlinePassed,
  TaskAwayStatus,
} from "src/utils/action-user";
import { UserActionRelationPillStatus } from "../user/dto/user-action-relations.dto";
import { findLatestTerminalActivity } from "./action-activity-status";
import type { ActionActivity } from "./entities/action-activity.entity";
import {
  ActionAvailability,
  loadedActionEvents,
  type Action,
} from "./entities/action.entity";
import { activitiesSinceRelaunch } from "./relaunch";
import { isStaffPreviewActiveFor } from "./staff-preview";
import { resolveUserActionPillStatus } from "./user-action-pill-status";

/**
 * The viewer's full status on one action — the single composition point for
 * the four independent user↔action axes:
 *
 * 1. **assignment** (`assigned`): cohort membership + contract rule
 * 2. **completion permission** (`canComplete`)
 * 3. **activity relation** (`relation` / `withdrawal`): latest terminal activity
 * 4. **away** (`away`): now-relative away phase
 *
 * plus the overlays/derivations every view needs (`dismissed`, `deadline*`,
 * `display`). Exposed on the wire as `ActionDto.viewer`. The legacy flat
 * fields (`shouldParticipate`, `canParticipate`, `userRelation`, `awayStatus`)
 * are aliases with pre-viewer semantics; they go away once all apps read
 * `viewer`.
 */
export type UserActionStatus = {
  /**
   * Is the viewer assigned this action? Cohort membership plus the contract
   * rule (onboarding → first contract signed at/after phase start; otherwise →
   * a contract held at the end of the member-action window, which is
   * `optional` where it didn't cover the whole window).
   *
   * Unlike the legacy `shouldParticipate` field, dismissal does NOT revoke
   * assignment — it's a view-only overlay (see `dismissed`).
   */
  assigned: boolean;
  /**
   * Is this action optional for the viewer? Viewer-facing copy reads this
   * rather than `Action.optional`, which describes the action and its cohort.
   */
  optional: boolean;
  /**
   * Why `optional` is true where `Action.optional` is false; null otherwise.
   * Viewer-facing copy names the reason, so widening `optional` for a new
   * reason means adding a variant.
   */
  optionalReason: ViewerOptionalReason | null;
  /**
   * Assigned optionally because the viewer's contract misses part of the
   * member-action window. Unlike
   * `optionalReason`, also set where `Action.optional` is true.
   */
  contractGap: boolean;
  /**
   * May the viewer complete this action? Deliberately looser than `assigned`:
   * members without an active contract may still complete regular actions —
   * they're just not expected to (no home-page listing, no reminders, no
   * suspension accounting). Decided 2026-07. See
   * {@link computeCompletionBlock} for the exact rule.
   */
  canComplete: boolean;
  /** Latest terminal activity: completed, withdrawn, or none. */
  relation: ViewerActionRelation;
  /** Why the viewer withdrew; only set when `relation` is `Withdrawn`. */
  withdrawal: UserActionWithdrawal | null;
  /**
   * View-only "mark as seen" overlay: the viewer hid this action's card from
   * their home page. NOT a relation — a dismissed action is still assigned,
   * reminded, completable, and counted for suspension. See the
   * `ActionActivityType.USER_DISMISSED` doc in `common/`.
   */
  dismissed: boolean;
  /** Now-relative away phase over the member-action window. */
  away: TaskAwayStatus;
  /**
   * Has a member-action phase opened (some member-action event is in the
   * past)? Distinguishes "not started yet" from "mid-window" — `deadline*`
   * alone can't. The client-side gate for showing/enabling the task form.
   */
  memberActionStarted: boolean;
  /** End of the member-action window, if one exists. */
  deadlineAt: Date | null;
  deadlinePassed: boolean;
  staffPreview: boolean;
  /**
   * This action's 1-based place in the new-member sequence while the viewer
   * is on it; null otherwise. The viewer's required one is the pick with
   * `optional` false.
   */
  sequenceStep: number | null;
  /**
   * The single-enum collapse of the above for display (same value the
   * leader/admin member tables show as pills).
   */
  display: UserActionRelationPillStatus;
} & (
  | { optionalReason: null }
  | { optional: true; optionalReason: ViewerOptionalReason }
);

export enum ViewerActionRelation {
  Completed = "completed",
  Withdrawn = "withdrawn",
  None = "none",
}

export enum ViewerOptionalReason {
  /** The viewer's contract missed part of the member-action window. */
  ContractGap = "contract_gap",
  /** The viewer's part has this action as optional work. */
  PartitionPart = "partition_part",
  /** Always-on work, which no week requires. */
  AlwaysOn = "always_on",
  /** The viewer's required task is their current new-member sequence task. */
  NewMemberSequence = "new_member_sequence",
}

/** The viewer's place in the new-member sequence, while they are on it. */
export type ViewerSequence = {
  actionIds: readonly number[];
  currentActionId: number;
};

/** Assigned as a pair, so the union's correlation survives the assignment. */
type ViewerOptionality =
  | { optional: boolean; optionalReason: null }
  | { optional: true; optionalReason: ViewerOptionalReason };

export type UserActionWithdrawal = {
  reason: WithdrawalOption;
  /** Free-text reason; required for `moral`/`other`, absent for `out_of_time`. */
  note: string | null;
};

export enum CompletionBlock {
  PreventCompletion = "prevent_completion",
  NotInCohort = "not_in_cohort",
  DeadlinePassed = "deadline_passed",
  OnboardingContractUnsigned = "onboarding_contract_unsigned",
}

type CompletionRuleParams = {
  action: Pick<
    Action,
    | "preventCompletion"
    | "onboarding"
    | "memberActionPhase"
    | "shouldCompleteAfterDeadline"
  >;
  user: Pick<User, "contractEvents">;
  inCohort: boolean;
  now: Date;
};

/**
 * Completion-permission rule — the pure core of
 * `MemberActionsService.findCompletionBlock` (the `ActionDto.canParticipate` wire
 * field and the server-side gate on the complete mutation).
 *
 * Policy (decided 2026-07): contract state is NOT a completion gate for
 * regular actions — a lapsed/suspended in-cohort member may still complete.
 * Onboarding actions keep the join-timing contract gate because the onboarding
 * sequence exists to get the contract signed. Dismissal and away never block
 * completion. Past the deadline, only `shouldCompleteAfterDeadline` keeps it
 * open; staff corrections bypass this rule entirely.
 */
export function computeCompletionBlock(
  params: CompletionRuleParams,
): CompletionBlock | null {
  const { action, user, inCohort, now } = params;

  if (action.preventCompletion) {
    return CompletionBlock.PreventCompletion;
  }
  if (!inCohort) {
    return CompletionBlock.NotInCohort;
  }
  if (
    !action.shouldCompleteAfterDeadline &&
    hasMemberActionDeadlinePassed(
      action.memberActionPhase.deadlineEvent?.date,
      now,
    )
  ) {
    return CompletionBlock.DeadlinePassed;
  }
  if (
    action.onboarding &&
    !computeContractSignedAfterOnboardingStart({
      user,
      memberActionPhaseStart: action.memberActionPhase.event?.date ?? null,
    })
  ) {
    return CompletionBlock.OnboardingContractUnsigned;
  }
  return null;
}

export function computeCanCompleteAction(params: CompletionRuleParams) {
  return computeCompletionBlock(params) === null;
}

/**
 * The viewer's standing in an action's cohort, evaluated regardless of
 * dismissal (an overlay, not an assignment input).
 */
export type ViewerCohort = {
  /**
   * The saved cohort decision admits them. The live cohort
   * (`computeIsInActionCohort`) stands in before launch, on a public-only
   * action, and for the actions `reconcileForUser` leaves undecided.
   */
  admitted: boolean;
  /**
   * Admitted, or in the live cohort: completion stays open to a member the
   * decision left out, without assigning it to them.
   */
  eligible: boolean;
  /** The saved decision admits them as optional work, as a part's row can. */
  optionalRow: boolean;
};

/**
 * Resolves the viewer's {@link UserActionStatus} for one action. Pure —
 * callers fetch, this computes. `activities` are the viewer's activities on
 * this action, all types.
 */
export function resolveUserActionStatus(params: {
  action: Pick<
    Action,
    | "id"
    | "events"
    | "memberActionPhase"
    | "onboarding"
    | "availability"
    | "relaunchedAt"
    | "optional"
    | "preventCompletion"
    | "shouldCompleteAfterDeadline"
    | "staffPreview"
    | "archived"
  >;
  user: Pick<
    User,
    | "contractEvents"
    | "hasActiveContractInFullRange"
    | "hasActiveContractAt"
    | "awayRanges"
    | "isAwayAtAnyPointInRange"
    | "staff"
  >;
  cohort: ViewerCohort;
  activities: Pick<
    ActionActivity,
    "id" | "type" | "createdAt" | "declineReason" | "isMoral" | "outOfTime"
  >[];
  /** Whether the viewer sees the action read-only as its author (`ActionVisibilityService.isAuthorPreview`). */
  authorPreview: boolean;
  sequence: ViewerSequence | null;
  now: Date;
}): UserActionStatus {
  const { action, user, cohort, authorPreview, sequence, now } = params;
  const activities = activitiesSinceRelaunch(action, params.activities);

  const dismissed = activities.some(
    (activity) => activity.type === ActionActivityType.USER_DISMISSED,
  );

  const terminal = findLatestTerminalActivity(activities);
  let relation = ViewerActionRelation.None;
  let withdrawal: UserActionWithdrawal | null = null;
  let activityStatus: UserActionRelationPillStatus | null = null;
  if (terminal) {
    switch (terminal.type) {
      case ActionActivityType.USER_COMPLETED:
        relation = ViewerActionRelation.Completed;
        activityStatus = UserActionRelationPillStatus.Completed;
        break;
      case ActionActivityType.USER_WONT_COMPLETE:
        relation = ViewerActionRelation.Withdrawn;
        activityStatus = UserActionRelationPillStatus.WontComplete;
        withdrawal = {
          reason: withdrawalOptionFromFlags(terminal),
          note: terminal.declineReason,
        };
        break;
      default:
        throw new Error(
          `unknown terminal activity type: ${terminal.type satisfies never}`,
        );
    }
  }

  const assignment = computeActionAssignment({
    action,
    user,
    inCohort: cohort.admitted,
    // Dismissal is an overlay, not an assignment input (unlike the legacy
    // `shouldParticipate` field, which still folds it in).
    dismissed: false,
    now,
  });
  const assigned = assignment !== ActionAssignment.Unassigned;
  const optionality: ViewerOptionality = action.optional
    ? { optional: true, optionalReason: null }
    : cohort.admitted && cohort.optionalRow
      ? { optional: true, optionalReason: ViewerOptionalReason.PartitionPart }
      : assignment === ActionAssignment.Optional
        ? { optional: true, optionalReason: ViewerOptionalReason.ContractGap }
        : assignment === ActionAssignment.Required
          ? requiredOptionality({ action, sequence })
          : { optional: false, optionalReason: null };
  const sequenceIndex = sequence?.actionIds.indexOf(action.id) ?? -1;

  const awayDuringWindow = computeIsAwayDuringWindow({ action, user });

  // Single-user equivalent of the participant roster
  // (`findParticipantIdsForActions`) read from saved decisions:
  // "expected to act ∪ completed anyway".
  const isParticipant =
    relation === ViewerActionRelation.Completed ||
    (assigned &&
      !awayDuringWindow &&
      relation !== ViewerActionRelation.Withdrawn);

  const deadlineAt = action.memberActionPhase.deadlineEvent?.date ?? null;
  const deadlinePassed = hasMemberActionDeadlinePassed(deadlineAt, now);

  return {
    assigned,
    ...optionality,
    contractGap: assignment === ActionAssignment.Optional,
    canComplete: computeCanCompleteAction({
      action,
      user,
      inCohort: cohort.eligible,
      now,
    }),
    relation,
    withdrawal,
    dismissed,
    away: computeMemberActionAwayStatus({ action, user, now }),
    memberActionStarted: hasMemberActionStarted(
      loadedActionEvents(action),
      now,
    ),
    deadlineAt,
    deadlinePassed,
    staffPreview:
      authorPreview || isStaffPreviewActiveFor({ user, action, now }),
    sequenceStep: sequenceIndex === -1 ? null : sequenceIndex + 1,
    display: resolveUserActionPillStatus({
      isJoined: isParticipant,
      isAway: cohort.admitted && awayDuringWindow,
      optional: optionality.optional,
      deadlinePassed,
      activityStatus,
    }),
  };
}

/**
 * Optionality of an action the viewer's cohort and contract require: an
 * always-on action is optional unless it is their current sequence task, and
 * that task makes their weekly work optional.
 */
function requiredOptionality(params: {
  action: Pick<Action, "id" | "availability" | "onboarding">;
  sequence: ViewerSequence | null;
}): ViewerOptionality {
  const { action, sequence } = params;
  switch (action.availability) {
    case ActionAvailability.AlwaysOn:
      return sequence?.currentActionId === action.id
        ? { optional: false, optionalReason: null }
        : { optional: true, optionalReason: ViewerOptionalReason.AlwaysOn };
    case ActionAvailability.Weekly:
      return sequence && !action.onboarding
        ? {
            optional: true,
            optionalReason: ViewerOptionalReason.NewMemberSequence,
          }
        : { optional: false, optionalReason: null };
    default:
      throw new Error(
        `unknown availability: ${action.availability satisfies never}`,
      );
  }
}

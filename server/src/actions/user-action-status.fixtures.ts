import { ActionActivityType } from "@alliance/common/actionActivity";
import { memberActionPhase } from "@alliance/common/actionEvent";
import { milliseconds } from "date-fns";
import { millisecondsInDay } from "date-fns/constants";
import {
  ContractEvent,
  ContractEventType,
} from "src/user/entities/contract-event.entity";
import { UserAwayRange } from "src/user/entities/user-away-range.entity";
import { User } from "src/user/entities/user.entity";
import type { ActionEvent } from "./entities/action-event.entity";
import { ActionStatus } from "./entities/action-event.entity";
import { ActionAvailability } from "./entities/action.entity";
import { resolveUserActionStatus } from "./user-action-status";

/** Fixed "now": 7 days into a 14-day member-action window by default. */
export const NOW = new Date("2026-01-08T00:00:00Z");
export const PHASE_START = new Date(NOW.getTime() - 7 * millisecondsInDay);
export const DEADLINE = new Date(NOW.getTime() + 7 * millisecondsInDay);
export const LONG_BEFORE = new Date(
  PHASE_START.getTime() - 30 * millisecondsInDay,
);

export type ResolveParams = Parameters<typeof resolveUserActionStatus>[0];

export function makeEvents(params?: {
  start?: Date;
  deadline?: Date | null;
}): ActionEvent[] {
  const { start = PHASE_START, deadline = DEADLINE } = params ?? {};
  const events = [
    { date: start, newStatus: ActionStatus.MemberAction },
    ...(deadline
      ? [{ date: deadline, newStatus: ActionStatus.Resolution }]
      : []),
  ];
  return events as ActionEvent[];
}

export function makeAction(
  overrides: Partial<ResolveParams["action"]> & { events?: ActionEvent[] } = {},
): ResolveParams["action"] {
  const events = overrides.events ?? makeEvents();
  return {
    id: 1,
    availability: ActionAvailability.Weekly,
    relaunchedAt: [],
    onboarding: false,
    optional: false,
    preventCompletion: false,
    shouldCompleteAfterDeadline: false,
    staffPreview: false,
    archived: false,
    ...overrides,
    events,
    memberActionPhase: memberActionPhase(events),
  };
}

let contractEventSeq = 0;
export function contractEvent(
  date: Date,
  type: ContractEventType,
): ContractEvent {
  return Object.assign(new ContractEvent(), {
    id: ++contractEventSeq,
    date,
    type,
  });
}

export const signed = (date: Date) =>
  contractEvent(date, ContractEventType.SIGNED);
export const suspended = (date: Date) =>
  contractEvent(date, ContractEventType.SUSPENDED);

export const AWAY_AROUND_NOW = [
  Object.assign(new UserAwayRange(), {
    startDate: new Date(NOW.getTime() - millisecondsInDay),
    endDate: new Date(NOW.getTime() + millisecondsInDay),
  }),
];

export function makeUser(
  overrides: Partial<
    Pick<User, "contractEvents" | "awayRanges" | "staff">
  > = {},
): ResolveParams["user"] {
  return new User({
    contractEvents: [signed(LONG_BEFORE)],
    awayRanges: [],
    staff: false,
    ...overrides,
  });
}

export function makeLapsedUser(): ResolveParams["user"] {
  return makeUser({
    contractEvents: [
      signed(LONG_BEFORE),
      suspended(new Date(PHASE_START.getTime() - millisecondsInDay)),
    ],
  });
}

let activitySeq = 0;
export function activity(
  type: ActionActivityType,
  overrides: Partial<ResolveParams["activities"][number]> = {},
): ResolveParams["activities"][number] {
  return {
    id: ++activitySeq,
    type,
    createdAt: new Date(
      PHASE_START.getTime() + activitySeq * milliseconds({ minutes: 1 }),
    ),
    declineReason: null,
    isMoral: null,
    outOfTime: null,
    ...overrides,
  };
}

export function resolve(
  overrides: Partial<ResolveParams> = {},
): ReturnType<typeof resolveUserActionStatus> {
  return resolveUserActionStatus({
    action: makeAction(),
    user: makeUser(),
    cohort: { admitted: true, eligible: true, optionalRow: false },
    activities: [],
    authorPreview: false,
    sequence: null,
    now: NOW,
    ...overrides,
  });
}

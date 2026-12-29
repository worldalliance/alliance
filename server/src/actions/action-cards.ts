import { ActionActivityType } from "@alliance/common/actionActivity";
import type { ActionActivity } from "./entities/action-activity.entity";
import { ActionStatus, type ActionEvent } from "./entities/action-event.entity";

/**
 * Each action's completion that stands: the member's latest completion or
 * withdrawal, kept only when it is a completion. Expects newest first.
 */
export function standingCompletions(
  decisions: readonly ActionActivity[],
): Map<number, ActionActivity> {
  return new Map(
    [...newestPerAction(decisions)].filter(
      ([, decision]) => decision.type === ActionActivityType.USER_COMPLETED,
    ),
  );
}

/** The first of each action's items, given newest first. */
export function newestPerAction<T extends { actionId: number }>(
  items: readonly T[],
): Map<number, T> {
  const newest = new Map<number, T>();
  for (const item of items) {
    if (!newest.has(item.actionId)) newest.set(item.actionId, item);
  }
  return newest;
}

/** When members could first take an action, from its events. */
export function memberActionStart(
  events: readonly Pick<ActionEvent, "date" | "newStatus">[],
): Date | null {
  const starts = events
    .filter(({ newStatus }) => newStatus === ActionStatus.MemberAction)
    .map(({ date }) => date.getTime());
  return starts.length > 0 ? new Date(Math.min(...starts)) : null;
}

import type { Action } from "./entities/action.entity";

export function latestRelaunch(
  action: Pick<Action, "relaunchedAt">,
): Date | null {
  return action.relaunchedAt.reduce<Date | null>(
    (latest, date) => (!latest || date > latest ? date : latest),
    null,
  );
}

/**
 * The member's activities that count toward their standing on the action: a
 * relaunch starts it afresh, so earlier completions, withdrawals and
 * dismissals no longer take it out of their queue.
 */
export function activitiesSinceRelaunch<T extends { createdAt: Date }>(
  action: Pick<Action, "relaunchedAt">,
  activities: T[],
): T[] {
  const since = latestRelaunch(action);
  return since
    ? activities.filter((activity) => activity.createdAt >= since)
    : activities;
}

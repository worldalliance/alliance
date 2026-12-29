import { sqlIsLatestCompletion } from "./action-activity-status";

/**
 * Joins `mine`, a member's standing completions, to `other`, another member's
 * of the same action. Onboarding actions are left out, since nearly everyone
 * has done them, and so is `exceptActionId`, a parameter that may be null.
 */
export const sqlCoCompletions = (params: {
  userId: string;
  exceptActionId: string;
}) =>
  `action_activity mine
   JOIN action shared ON shared.id = mine."actionId"
     AND NOT shared.onboarding
     AND shared.id IS DISTINCT FROM ${params.exceptActionId}::int
   JOIN action_activity other
     ON other."actionId" = mine."actionId" AND other."userId" <> mine."userId"
     AND ${sqlIsLatestCompletion("other")}
   WHERE mine."userId" = ${params.userId}
     AND ${sqlIsLatestCompletion("mine")}`;

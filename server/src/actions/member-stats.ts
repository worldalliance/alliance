import { ActionStatus } from "./entities/action-event.entity";
import {
  ViewerActionRelation,
  type UserActionStatus,
} from "./user-action-status";

export type MemberTask = {
  status: ActionStatus;
  viewer:
    | Pick<
        UserActionStatus,
        | "assigned"
        | "optional"
        | "awayDuringWindow"
        | "deadlinePassed"
        | "relation"
      >
    | undefined;
};

export type MemberTaskCounts = { completed: number; assigned: number };

/**
 * Required tasks assigned to the member, leaving out optional ones. A task
 * counts once the member completes it or its deadline passes, so a task still
 * open doesn't count against them, nor does one they missed while away or one
 * staff abandoned.
 */
export function countMemberTasks(
  tasks: readonly MemberTask[],
): MemberTaskCounts {
  let completed = 0;
  let assigned = 0;
  for (const { status, viewer } of tasks) {
    if (!viewer?.assigned || viewer.optional) continue;
    const done = viewer.relation === ViewerActionRelation.Completed;
    const missed =
      viewer.deadlinePassed &&
      !viewer.awayDuringWindow &&
      status !== ActionStatus.Abandoned;
    if (!done && !missed) continue;
    assigned += 1;
    if (done) completed += 1;
  }
  return { completed, assigned };
}

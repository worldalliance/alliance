import { ActionStatus } from "./entities/action-event.entity";
import {
  ViewerActionRelation,
  type UserActionStatus,
} from "./user-action-status";

const MEMBER_ACTION_OVER: Record<ActionStatus, boolean> = {
  [ActionStatus.Draft]: false,
  [ActionStatus.Planned]: false,
  [ActionStatus.OfficeAction]: false,
  [ActionStatus.MemberAction]: false,
  [ActionStatus.Resolution]: true,
  [ActionStatus.Completed]: true,
  [ActionStatus.Failed]: true,
  // Staff stopped the action, so only a member who completed it is counted.
  [ActionStatus.Abandoned]: false,
};

export type MemberTask = {
  status: ActionStatus;
  viewer:
    | Pick<
        UserActionStatus,
        "assigned" | "optional" | "awayDuringWindow" | "relation"
      >
    | undefined;
};

export type MemberTaskCounts = { completed: number; assigned: number };

/**
 * Required tasks assigned to the member, leaving out optional ones. A task
 * counts once the member completes it or its member action is over, so a task
 * still open doesn't count against them, nor does one they missed while away.
 */
export function countMemberTasks(
  tasks: readonly MemberTask[],
): MemberTaskCounts {
  let completed = 0;
  let assigned = 0;
  for (const { status, viewer } of tasks) {
    if (!viewer?.assigned || viewer.optional) continue;
    const done = viewer.relation === ViewerActionRelation.Completed;
    if (!done && (!MEMBER_ACTION_OVER[status] || viewer.awayDuringWindow)) {
      continue;
    }
    assigned += 1;
    if (done) completed += 1;
  }
  return { completed, assigned };
}

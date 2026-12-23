import { describe, expect, it } from "bun:test";
import { ActionStatus } from "./entities/action-event.entity";
import { countMemberTasks, type MemberTask } from "./member-stats";
import { ViewerActionRelation } from "./user-action-status";

const task = (
  overrides: Partial<NonNullable<MemberTask["viewer"]>> & {
    status?: ActionStatus;
  } = {},
): MemberTask => {
  const { status = ActionStatus.OfficeAction, ...viewer } = overrides;
  return {
    status,
    viewer: {
      assigned: true,
      optional: false,
      awayDuringWindow: false,
      deadlinePassed: true,
      relation: ViewerActionRelation.None,
      ...viewer,
    },
  };
};

const completed = { relation: ViewerActionRelation.Completed };

describe("countMemberTasks", () => {
  it("counts required tasks whose deadline has passed, whatever stage follows, and those completed", () => {
    expect(
      countMemberTasks([
        task(completed),
        task(),
        task({ status: ActionStatus.Completed }),
        task({ status: ActionStatus.Failed, ...completed }),
      ]),
    ).toEqual({ completed: 2, assigned: 4 });
  });

  it("leaves out optional and unassigned tasks, even when completed", () => {
    expect(
      countMemberTasks([
        task({ optional: true, ...completed }),
        task({ assigned: false, ...completed }),
        { status: ActionStatus.OfficeAction, viewer: undefined },
      ]),
    ).toEqual({ completed: 0, assigned: 0 });
  });

  it("leaves out a task missed while away, but counts one completed while away", () => {
    expect(
      countMemberTasks([
        task({ awayDuringWindow: true }),
        task({ awayDuringWindow: true, ...completed }),
      ]),
    ).toEqual({ completed: 1, assigned: 1 });
  });

  it("counts an open task only once the member completes it", () => {
    expect(
      countMemberTasks([
        task({ status: ActionStatus.MemberAction, deadlinePassed: false }),
        task({
          status: ActionStatus.MemberAction,
          deadlinePassed: false,
          ...completed,
        }),
      ]),
    ).toEqual({ completed: 1, assigned: 1 });
  });

  it("counts an abandoned task only when the member completed it", () => {
    expect(
      countMemberTasks([
        task({ status: ActionStatus.Abandoned }),
        task({ status: ActionStatus.Abandoned, ...completed }),
      ]),
    ).toEqual({ completed: 1, assigned: 1 });
  });

  it("counts a withdrawn task as assigned but not completed", () => {
    expect(
      countMemberTasks([task({ relation: ViewerActionRelation.Withdrawn })]),
    ).toEqual({ completed: 0, assigned: 1 });
  });
});

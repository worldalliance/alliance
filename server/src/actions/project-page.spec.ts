import { membersJoinedByTask } from "./action-participants.service";
import {
  type PlannableAction,
  planProjectTasks,
  type ProjectPageAction,
  uniqueCompleters,
} from "./project-page";
import { ViewerActionRelation } from "./user-action-status";

const launchedOn = (day: number) => [
  { date: new Date(Date.UTC(2026, 0, day)), newStatus: "member_action" },
];

const dto = (
  id: number,
  overrides: Partial<PlannableAction> = {},
): PlannableAction => ({
  id,
  name: `Action ${id}`,
  usersJoined: 0,
  events: launchedOn(id),
  ...overrides,
});

const row = (
  id: number,
  projectTaskId: number | null,
  membersJoined = 0,
): ProjectPageAction => ({
  id,
  name: `Action ${id}`,
  usersJoined: id,
  projectTaskId,
  projectTask:
    projectTaskId === null
      ? null
      : { name: `Task ${projectTaskId}`, membersJoined },
});

const assigned = {
  viewer: { assigned: true, relation: ViewerActionRelation.None },
};

describe("planProjectTasks", () => {
  it("shows each task once, through the variant the viewer is assigned", () => {
    const planned = planProjectTasks({
      urlAction: dto(2),
      projectActions: [row(1, 10, 7), row(2, 10, 7), row(3, 10, 7), row(4, 11)],
      feed: [dto(1), dto(2), dto(3, assigned), dto(4)],
    });
    expect(planned).toEqual([
      {
        id: 10,
        name: "Task 10",
        actionIds: [1, 2, 3],
        membersJoined: 7,
        shownActionId: 3,
      },
      {
        id: 11,
        name: "Task 11",
        actionIds: [4],
        membersJoined: 0,
        shownActionId: 4,
      },
    ]);
  });

  it("shows the URL's variant when the viewer takes part in none, and hides tasks the feed lists no variant of", () => {
    const planned = planProjectTasks({
      urlAction: dto(2),
      projectActions: [row(1, 10), row(2, 10), row(5, null)],
      feed: [dto(1)],
    });
    expect(planned.map((task) => task.shownActionId)).toEqual([2]);
  });

  it("orders tasks by their shown variant's launch, unlaunched last", () => {
    const planned = planProjectTasks({
      urlAction: dto(1),
      projectActions: [row(1, 10), row(2, 11), row(3, 12)],
      feed: [dto(1, { events: [] }), dto(2), dto(3)],
    });
    expect(planned.map((task) => task.id)).toEqual([11, 12, 10]);
  });

  it("makes an action in no project its own task", () => {
    expect(
      planProjectTasks({
        urlAction: dto(9, { usersJoined: 4 }),
        projectActions: [],
        feed: [],
      }),
    ).toEqual([
      {
        id: null,
        name: "Action 9",
        actionIds: [9],
        membersJoined: 4,
        shownActionId: 9,
      },
    ]);
  });
});

describe("uniqueCompleters", () => {
  it("counts a member who completed two variants once", () => {
    expect(
      uniqueCompleters({
        actionIds: [1, 2],
        completions: [
          { userId: 5, actionId: 1 },
          { userId: 5, actionId: 2 },
          { userId: 6, actionId: 2 },
          { userId: 7, actionId: 3 },
        ],
      }),
    ).toBe(2);
  });
});

describe("membersJoinedByTask", () => {
  it("counts each task's participants once across its variants", () => {
    expect(
      membersJoinedByTask({
        actions: [
          { id: 1, projectTaskId: 10 },
          { id: 2, projectTaskId: 10 },
          { id: 3, projectTaskId: null },
        ],
        participantIds: new Map([
          [1, [5, 6]],
          [2, [6, 7]],
          [3, [8]],
        ]),
      }),
    ).toEqual([{ id: 10, membersJoined: 3 }]);
  });
});

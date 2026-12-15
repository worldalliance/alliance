import type {
  ActionUpdateDto,
  GeneralUpdateDto,
  ProjectPageContentDto,
  ProjectPageTaskDto,
} from "../client";
import {
  buildProjectTimeline,
  ProjectTimelineItemKind,
} from "./projectTimeline";
import { makeAction, makeEvent } from "./testFixtures";

const now = new Date("2026-06-15T12:00:00.000Z");
const day = (d: number) => new Date(Date.UTC(2026, 5, d)).toISOString();

function makeTask(
  overrides: Partial<ProjectPageTaskDto> & {
    action: ProjectPageTaskDto["action"];
  },
): ProjectPageTaskDto {
  return {
    id: overrides.action.id,
    name: overrides.action.name,
    actionIds: [overrides.action.id],
    membersJoined: 0,
    membersCompleted: 0,
    ...overrides,
  };
}

function makeUpdate(overrides: Partial<ActionUpdateDto>): ActionUpdateDto {
  return {
    id: 1,
    title: "",
    date: day(1),
    actionId: 1,
    visibleAt: null,
    notifyType: "none",
    notifiedAt: null,
    shortNotifString: "",
    associatedEventId: null,
    schemaSnapshotId: 1,
    schema: {},
    cardImage: null,
    ...overrides,
  };
}

const content = (
  tasks: ProjectPageTaskDto[],
  generalUpdates: GeneralUpdateDto[] = [],
): ProjectPageContentDto => ({
  header: { id: 1, name: "Project", summary: "", image: null },
  tasks,
  generalUpdates,
});

describe("buildProjectTimeline", () => {
  it("orders tasks, their events and updates oldest first, unlaunched tasks last", () => {
    const first = makeTask({
      action: makeAction({
        id: 10,
        events: [
          makeEvent({ id: 100, newStatus: "member_action", date: day(1) }),
          makeEvent({ id: 101, newStatus: "office_action", date: day(8) }),
        ],
        updates: [
          makeUpdate({ id: 1, date: day(3) }),
          makeUpdate({ id: 2, date: day(9), associatedEventId: 101 }),
          makeUpdate({ id: 3, date: day(20) }),
        ],
      }),
    });
    const second = makeTask({
      action: makeAction({
        id: 20,
        events: [
          makeEvent({ id: 200, newStatus: "member_action", date: day(10) }),
        ],
      }),
    });
    const draft = makeTask({ action: makeAction({ id: 30, events: [] }) });

    const { items, highlightedIndex, openIndex } = buildProjectTimeline({
      content: content([draft, second, first]),
      openActionId: 20,
      now,
    });

    expect(items.map((item) => item.key)).toEqual([
      "task-10",
      "update-1",
      "task-10-event-101",
      "task-20",
      "task-30",
    ]);
    const deadline = items[2];
    expect(
      deadline.kind === ProjectTimelineItemKind.TaskEvent &&
        deadline.updates.map((u) => u.id),
    ).toEqual([2]);
    expect(highlightedIndex).toBe(3);
    expect(openIndex).toBe(3);
  });

  it("shows an always-on task once, with its relaunches as their own items", () => {
    const task = makeTask({
      action: makeAction({
        id: 10,
        availability: "always_on",
        relaunchedAt: [day(5)],
        events: [
          makeEvent({ id: 100, newStatus: "member_action", date: day(1) }),
        ],
      }),
    });
    const { items } = buildProjectTimeline({
      content: content([task]),
      openActionId: 10,
      now,
    });
    expect(items.map((item) => item.kind)).toEqual([
      ProjectTimelineItemKind.Task,
      ProjectTimelineItemKind.TaskRelaunch,
    ]);
  });

  it("places general updates at their start", () => {
    const task = makeTask({
      action: makeAction({
        id: 10,
        events: [
          makeEvent({ id: 100, newStatus: "member_action", date: day(1) }),
        ],
      }),
    });
    const generalUpdate: GeneralUpdateDto = {
      id: 7,
      name: "News",
      startDate: day(2),
      endDate: null,
      priority: 0,
      schema: {},
    };
    const { items } = buildProjectTimeline({
      content: content([task], [generalUpdate]),
      openActionId: 10,
      now,
    });
    expect(items.map((item) => item.key)).toEqual([
      "task-10",
      "general-update-7",
    ]);
  });

  it("finds the open task by any of its variants", () => {
    const task = makeTask({
      action: makeAction({ id: 10, events: [] }),
      actionIds: [10, 11],
    });
    expect(
      buildProjectTimeline({ content: content([task]), openActionId: 11, now })
        .openIndex,
    ).toBe(0);
  });
});

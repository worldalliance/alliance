import { makeAction, makeEvent, makeViewer } from "./testFixtures";
import {
  describedNextTaskName,
  describeNextTask,
  nextTask,
  optionalTasksLeft,
} from "./useNextTask";

const top = makeAction({ id: 1, priority: 3 });
const second = makeAction({ id: 2, priority: 2 });
const kora = makeAction({ id: 3, priority: 1, taskKind: "kora_review" });

it("picks the task the tasks page lists first, leaving out the finished one", () => {
  expect(
    nextTask({ actions: [second, kora, top], finishedActionId: 2 })?.action.id,
  ).toBe(1);
  expect(
    nextTask({ actions: [second, kora, top], finishedActionId: 1 })?.action.id,
  ).toBe(2);
});

it("keeps to the task already offered while it is still to do", () => {
  const offered = { finishedActionId: 1, offeredId: 3 };
  expect(nextTask({ actions: [second, kora], ...offered })?.action.id).toBe(3);
  expect(nextTask({ actions: [second], ...offered })?.action.id).toBe(2);
});

it("describes what the card shows besides the title, for screen readers", () => {
  const action = makeAction({
    id: 9,
    timeEstimate: 15,
    project: { id: 1, name: "AI laws", category: [] },
  });
  expect(describeNextTask({ action, optionalLeft: 13 })).toBe(
    "AI laws. 15 minutes. 13 optional tasks left",
  );
});

it("names the app's card by its title, then what else it shows, if anything", () => {
  const plain = makeAction({ id: 9, name: "Write to your MP" });
  expect(describedNextTaskName({ action: plain, optionalLeft: 0 })).toBe(
    "Next task: Write to your MP",
  );
  const timed = { ...plain, timeEstimate: 15 };
  expect(describedNextTaskName({ action: timed, optionalLeft: 0 })).toBe(
    "Next task: Write to your MP. 15 minutes",
  );
});

it("says when the task is due, between its time and the count", () => {
  jest.useFakeTimers();
  try {
    jest.setSystemTime(new Date("2026-03-01T12:00:00.000Z"));
    const action = makeAction({
      id: 9,
      timeEstimate: 15,
      events: [
        makeEvent({
          newStatus: "office_action",
          date: "2026-03-09T13:00:00.000Z",
        }),
      ],
    });
    expect(describeNextTask({ action, optionalLeft: 2 })).toBe(
      "15 minutes. 8 days left. 2 optional tasks left",
    );
  } finally {
    jest.useRealTimers();
  }
});

it("counts the optional tasks left, the next one included, and not the required", () => {
  const optional = (id: number) => makeAction({ id, optional: true });
  expect(
    nextTask({ actions: [top, optional(7), optional(8)], finishedActionId: 2 })
      ?.optionalLeft,
  ).toBe(2);
  expect(
    nextTask({ actions: [optional(7), optional(8)], finishedActionId: 8 })
      ?.optionalLeft,
  ).toBe(1);
});

it("counts and describes no optional tasks when only required ones are left", () => {
  const next = nextTask({ actions: [second, kora, top], finishedActionId: 1 });
  expect(next?.optionalLeft).toBe(0);
  expect(next && describeNextTask(next)).toBe("");
  expect(next && optionalTasksLeft(next)).toBeNull();
});

it("offers a Kora review task like any other", () => {
  expect(
    nextTask({ actions: [kora, top], finishedActionId: 1 })?.action.id,
  ).toBe(3);
});

it("skips tasks the tasks page doesn't list, and puts deferred ones last", () => {
  const done = makeAction({
    id: 4,
    priority: 9,
    viewer: makeViewer({ relation: "completed" }),
  });
  const deferred = makeAction({
    id: 5,
    priority: 9,
    viewer: makeViewer({ optional: true, optionalReason: "contract_gap" }),
  });
  expect(
    nextTask({ actions: [done, deferred, kora, top], finishedActionId: 1 })
      ?.action.id,
  ).toBe(3);
  expect(
    nextTask({ actions: [done, deferred, top], finishedActionId: 1 })?.action
      .id,
  ).toBe(5);
});

it("passes over a staff member's preview of an unpublished task", () => {
  const preview = makeAction({
    id: 6,
    priority: 9,
    status: "draft",
    viewer: makeViewer({ staffPreview: true }),
  });
  expect(
    nextTask({ actions: [preview, kora, top], finishedActionId: 1 })?.action.id,
  ).toBe(3);
});

it("finds none when the finished task was the last", () => {
  expect(nextTask({ actions: [top], finishedActionId: 1 })).toBeNull();
  expect(nextTask({ actions: [], finishedActionId: 1 })).toBeNull();
});

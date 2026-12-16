import { makeAction, makeViewer } from "./testFixtures";
import { describeNextTask, nextTask } from "./useNextTask";

const top = makeAction({ id: 1, priority: 3 });
const second = makeAction({ id: 2, priority: 2 });
const kora = makeAction({ id: 3, priority: 1, taskKind: "kora_review" });

it("picks the task the tasks page lists first, leaving out the finished one", () => {
  expect(nextTask([second, kora, top], 2)?.action.id).toBe(1);
  expect(nextTask([second, kora, top], 1)?.action.id).toBe(2);
});

it("describes what the card shows besides the title, for screen readers", () => {
  const action = makeAction({
    id: 9,
    timeEstimate: 15,
    project: { id: 1, name: "AI laws", category: [] },
  });
  expect(describeNextTask({ action, left: 13 })).toBe(
    "AI laws. 15 minutes. 13 optional tasks left",
  );
});

it("counts the tasks left, the next one included", () => {
  expect(nextTask([second, kora, top], 1)?.left).toBe(2);
});

it("offers a Kora review task like any other", () => {
  expect(nextTask([kora, top], 1)?.action.id).toBe(3);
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
  expect(nextTask([done, deferred, kora, top], 1)?.action.id).toBe(3);
  expect(nextTask([done, deferred, top], 1)?.action.id).toBe(5);
});

it("passes over a staff member's preview of an unpublished task", () => {
  const preview = makeAction({
    id: 6,
    priority: 9,
    status: "draft",
    viewer: makeViewer({ staffPreview: true }),
  });
  expect(nextTask([preview, kora, top], 1)?.action.id).toBe(3);
});

it("finds none when the finished task was the last", () => {
  expect(nextTask([top], 1)).toBeNull();
  expect(nextTask([], 1)).toBeNull();
});

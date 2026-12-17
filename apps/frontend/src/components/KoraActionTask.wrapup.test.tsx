import { KoraReviewPhase } from "@alliance/common/kora";
import { taskFlow } from "@alliance/shared/lib/copy";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
} from "@testing-library/react";
import { beforeEach, expect, test } from "bun:test";
import { testAuthUser } from "../stories/testData";
import {
  action,
  begin,
  INTRO_KEY,
  kora,
  nextTask,
  renderTask,
  serveKoraTask,
} from "./KoraActionTask.testing";
import { koraWrapUpSeenKey } from "./KoraActionWrapUp";

serveKoraTask();

const QUESTION = "How did the review go?";
const WRAP_UP_KEY = koraWrapUpSeenKey({
  userId: testAuthUser.id,
  actionId: action.id,
});

beforeEach(() => {
  localStorage.removeItem(WRAP_UP_KEY);
  kora.introForm = [
    {
      fields: [
        { type: "display", kind: "header", id: "h", text: "Before you start" },
      ],
    },
    { koraReview: true, fields: [] },
    {
      fields: [{ type: "input", kind: "textarea", id: "how", label: QUESTION }],
    },
  ];
});

const finished = async () => {
  kora.phase = KoraReviewPhase.Finished;
  renderTask(action);
  await begin();
};
const complete = () =>
  screen.findByRole("heading", { name: taskFlow.complete });

test("asks the wrap-up after the review, then says the task is complete", async () => {
  await finished();
  fireEvent.change(await screen.findByLabelText(QUESTION), {
    target: { value: "Clear" },
  });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.submit }));
  await complete();
  expect(kora.wrapUps).toMatchObject([
    { actionId: action.id, answers: { how: "Clear" } },
  ]);
});

test("offers the wrap-up once: skipping it or coming back leads to the completion screen", async () => {
  await finished();
  await screen.findByLabelText(QUESTION);
  fireEvent.click(
    screen.getByRole("button", { name: KORA_ACTION_COPY.wrapUpSkip }),
  );
  await complete();
  cleanup();

  renderTask(action);
  await begin();
  await complete();
  expect(screen.queryByLabelText(QUESTION)).toBeNull();
  expect(kora.wrapUps).toEqual([]);
});

test.each([taskFlow.submit, KORA_ACTION_COPY.wrapUpSkip])(
  "offers a task assigned while the wrap-up showed, left with %s",
  async (leave) => {
    kora.todo = [action];
    await finished();
    await screen.findByLabelText(QUESTION);
    await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
    kora.todo = [action, nextTask];
    fireEvent.click(screen.getByRole("button", { name: leave }));
    await complete();
    await screen.findByRole("button", {
      name: `${taskFlow.nextTask}: ${nextTask.name}`,
    });
  },
);

test("keeps the wrap-up open with an error when sending fails", async () => {
  kora.wrapUpRefused = true;
  await finished();
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.submit }));
  await screen.findByText(KORA_ACTION_COPY.wrapUpSubmitFailed);
  expect(screen.queryByRole("heading", { name: taskFlow.complete })).toBeNull();
});

test("asks nothing when there was nothing to review", async () => {
  kora.phase = KoraReviewPhase.NoneLeft;
  renderTask(action);
  await begin();
  await screen.findByText(KORA_ACTION_COPY.noneLeft);
  expect(screen.queryByLabelText(QUESTION)).toBeNull();
});

test("shows only the pages before the review as its intro", async () => {
  localStorage.removeItem(INTRO_KEY);
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: "Before you start" });
  // The review mounts hidden behind the intro, with buttons of the same names.
  const shown = (name: string) =>
    screen
      .queryAllByRole("button", { name })
      .filter((button) => !button.closest(".hidden"));
  expect(shown(taskFlow.next)).toEqual([]);
  expect(shown(taskFlow.continue)).toHaveLength(1);
  await waitFor(() => expect(screen.queryByLabelText(QUESTION)).toBeNull());
});

test("says when the wrap-up can't load, and lets the member skip it", async () => {
  kora.introFormRefused = true;
  await finished();
  await screen.findByText(KORA_ACTION_COPY.wrapUpLoadFailed);
  fireEvent.click(
    screen.getByRole("button", { name: KORA_ACTION_COPY.wrapUpSkip }),
  );
  await complete();
});

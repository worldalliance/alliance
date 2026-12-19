import { GENERIC_FAILURE } from "@alliance/common/errorMessage";
import { KoraReviewPhase } from "@alliance/common/kora";
import {
  outputFieldPublicToggle,
  taskFlow,
  withdrawalOptions,
  withdrawFromAction,
} from "@alliance/shared/lib/copy";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { makeAction, makeViewer } from "@alliance/shared/lib/testFixtures";
import { END_CARD_NAME } from "@alliance/shared/lib/useNextTask";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test } from "bun:test";
import {
  action,
  begin,
  beginButton,
  completedAction,
  kora,
  nextTask,
  renderTask,
  SENTENCE,
  serveKoraTask,
} from "./KoraActionTask.testing";

serveKoraTask();

test("opens the review over the page, with a close button that brings it back", async () => {
  renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  expect(document.querySelector(".prog")?.textContent).toBe("0 reviewed");
  fireEvent.click(
    screen.getAllByRole("button", { name: taskFlow.closeTask })[0]!,
  );
  await waitFor(() => expect(document.querySelector(".kr-app")).toBeNull());
  await beginButton();
});

test("continues a review already started, and one just left", async () => {
  renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  kora.started = true;
  fireEvent.click(
    screen.getAllByRole("button", { name: taskFlow.closeTask })[0]!,
  );
  await screen.findByRole("button", { name: taskFlow.continue });
});

test("stays open when the action completes behind it, and leaves with it on closing", async () => {
  renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  fireEvent.click(screen.getByText("Refetch"));
  expect(document.querySelector(".kr-app")).not.toBeNull();
  fireEvent.click(
    screen.getAllByRole("button", { name: taskFlow.closeTask })[0]!,
  );
  await waitFor(() => expect(document.querySelector(".kr-app")).toBeNull());
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: taskFlow.begin })).toBeNull(),
  );
});

test("starts closed on another review's page rather than carrying the open one over", async () => {
  const { show } = renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  show({ ...action, id: action.id + 1 });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

const withdrawOutOfTime = async () => {
  await screen.findByRole("heading", { name: withdrawalOptions });
  fireEvent.click(screen.getByRole("button", { name: /more than 15 minutes/ }));
  fireEvent.click(screen.getByRole("button", { name: "Withdraw" }));
};
const OUT_OF_TIME = { outOfTime: true, isMoral: false, reason: "" };

test("withdraws before the review is opened", async () => {
  renderTask(action);
  await beginButton();
  fireEvent.click(screen.getByRole("button", { name: withdrawFromAction }));
  await withdrawOutOfTime();
  await waitFor(() => expect(kora.withdrawn).toBe(1));
  expect(kora.withdrawals).toEqual([OUT_OF_TIME]);
});

test("withdraws from inside the review, closing it", async () => {
  renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  fireEvent.click(
    screen.getAllByRole("button", { name: withdrawFromAction })[0]!,
  );
  await withdrawOutOfTime();
  await waitFor(() => expect(kora.withdrawn).toBe(1));
  expect(kora.withdrawals).toEqual([OUT_OF_TIME]);
  await waitFor(() => expect(document.querySelector(".kr-app")).toBeNull());
});

test("withdraws from a review the member swiped into, back to their tasks", async () => {
  renderTask(action, { path: `/actions/${action.id}`, continuing: true });
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  fireEvent.click(
    screen.getAllByRole("button", { name: withdrawFromAction })[0]!,
  );
  await withdrawOutOfTime();
  await waitFor(() =>
    expect(screen.getByTestId("where").textContent).toBe("/tasks"),
  );
  expect(kora.withdrawn).toBe(1);
});

test("says so when a withdrawal fails, and stays", async () => {
  kora.withdrawRefused = true;
  renderTask(action);
  await beginButton();
  fireEvent.click(screen.getByRole("button", { name: withdrawFromAction }));
  await withdrawOutOfTime();
  expect((await screen.findByRole("alert")).textContent).toBe(GENERIC_FAILURE);
  expect(kora.withdrawn).toBe(0);
});

test("says the task is complete, and closes onto the page the member was on", async () => {
  kora.phase = KoraReviewPhase.Finished;
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: taskFlow.complete });
  expect(screen.queryByRole("button", { name: /review more/i })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: taskFlow.done }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test.each([
  { name: taskFlow.inviteFriend, leads: "/invites" },
  { name: taskFlow.taskDetails, leads: `/actions/${action.id}` },
])(
  "leads from the completion screen's header by $name to $leads, with no progress bar",
  async ({ name, leads }) => {
    kora.phase = KoraReviewPhase.Finished;
    renderTask(action);
    await begin();
    await screen.findByRole("heading", { name: taskFlow.complete });
    expect(screen.queryByRole("progressbar")).toBeNull();
    const link = screen.getByRole("link", { name });
    expect(link.getAttribute("href")).toBe(leads);
    expect(link.title).toBe(name);
    fireEvent.click(link);
    await waitFor(() =>
      expect(screen.getByTestId("where").textContent).toBe(leads),
    );
  },
);

test("leaves the completion screen as it is when its details open in another tab", async () => {
  kora.phase = KoraReviewPhase.Finished;
  renderTask(action);
  await begin();
  fireEvent.click(
    await screen.findByRole("link", { name: taskFlow.taskDetails }),
    { metaKey: true },
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 1000)));
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test("goes where the member went last when they press two header buttons in a row", async () => {
  kora.phase = KoraReviewPhase.Finished;
  renderTask(action);
  await begin();
  fireEvent.click(
    await screen.findByRole("link", { name: taskFlow.taskDetails }),
  );
  fireEvent.click(screen.getByRole("link", { name: taskFlow.inviteFriend }));
  await act(() => new Promise((resolve) => setTimeout(resolve, 1000)));
  expect(screen.getByTestId("where").textContent).toBe("/invites");
});

test("closes onto the task's page when its details are asked for there", async () => {
  kora.phase = KoraReviewPhase.Finished;
  const path = `/actions/${action.id}`;
  renderTask(action, { path, continuing: true });
  fireEvent.click(
    await screen.findByRole("button", { name: taskFlow.taskDetails }),
  );
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByTestId("where").textContent).toBe(path);
});

test("keeps the completion screen mounted as its card arrives", async () => {
  kora.phase = KoraReviewPhase.Finished;
  const list = Promise.withResolvers<Response>();
  kora.todoReply = () => list.promise;
  renderTask(action);
  await begin();
  const heading = await screen.findByRole("heading", {
    name: taskFlow.complete,
  });
  list.resolve(Response.json([action]));
  await screen.findByRole("button", { name: END_CARD_NAME });
  expect(heading.isConnected).toBe(true);
});

test("offers the member's next task on the completion screen, and goes to it", async () => {
  kora.phase = KoraReviewPhase.Finished;
  kora.todo = [action, nextTask];
  renderTask(action);
  await begin();
  const card = await screen.findByRole("button", {
    name: `${taskFlow.nextTask}: ${nextTask.name}`,
  });
  fireEvent.click(card);
  await waitFor(() =>
    expect(screen.getByTestId("where").textContent).toBe(
      `/actions/${nextTask.id}`,
    ),
  );
});

test.each([
  ["the task list", () => (kora.todoRefused = true)],
  [
    "the next task's form",
    () => (kora.todo = [action, { ...nextTask, taskFormId: 99 }]),
  ],
  [
    "the next task's details",
    () => {
      kora.todo = [action, nextTask];
      kora.nextDetailsRefused = true;
    },
  ],
])(
  "makes Done the main button, with no card, when %s can't load",
  async (_part, refuse) => {
    kora.phase = KoraReviewPhase.Finished;
    refuse();
    renderTask(action);
    await begin();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: taskFlow.done }).className,
      ).toContain("bg-black"),
    );
    expect(
      screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
  },
);

test("shows the end card when no task is left, which goes to the tasks page", async () => {
  kora.phase = KoraReviewPhase.Finished;
  kora.todo = [action];
  renderTask(action);
  await begin();
  fireEvent.click(await screen.findByRole("button", { name: END_CARD_NAME }));
  await waitFor(() =>
    expect(screen.getByTestId("where").textContent).toBe("/tasks"),
  );
  expect(screen.queryByRole("dialog")).toBeNull();
});

test("offers a task assigned while the member was reviewing", async () => {
  kora.todo = [action];
  const { queryClient } = renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  kora.todo = [action, nextTask];
  kora.phase = KoraReviewPhase.Finished;
  await act(() =>
    queryClient.invalidateQueries({
      queryKey: queryKeys.koraActionReview(action.id),
    }),
  );
  await screen.findByRole("button", {
    name: `${taskFlow.nextTask}: ${nextTask.name}`,
  });
});

test.each(["X", "Escape"])(
  "closes a review the member swiped into back to their tasks with its %s",
  async (control) => {
    renderTask(action, { path: `/actions/${action.id}`, continuing: true });
    await waitFor(() =>
      expect(document.querySelector(".kr-app")).not.toBeNull(),
    );
    if (control === "Escape") {
      fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    } else {
      fireEvent.click(
        screen.getAllByRole("button", { name: taskFlow.closeTask })[0]!,
      );
    }
    await waitFor(() =>
      expect(screen.getByTestId("where").textContent).toBe("/tasks"),
    );
  },
);

test("says when there is nothing to review, and closes onto the page the member was on", async () => {
  kora.phase = KoraReviewPhase.NoneLeft;
  renderTask(action);
  await begin();
  await screen.findByText(KORA_ACTION_COPY.noneLeft);
  fireEvent.click(screen.getByRole("button", { name: taskFlow.done }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test("shows the output once the action is complete, offering no more and no choice of who sees it", async () => {
  renderTask(completedAction());
  await screen.findByText(SENTENCE);
  expect(screen.queryByRole("button", { name: /review more/i })).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
});

const extraReviewShown = () =>
  waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());

test("offers more reviews on the completion screen while there are some, reviewing them in the same panel", async () => {
  kora.phase = KoraReviewPhase.Finished;
  kora.moreAvailable = true;
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: taskFlow.complete });
  fireEvent.click(
    await screen.findByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  await extraReviewShown();
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test("ends an extra review on the completion screen, without saying the task found nothing", async () => {
  kora.moreAvailable = true;
  kora.extraPhase = KoraReviewPhase.NoneLeft;
  renderTask(completedAction());
  fireEvent.click(
    await screen.findByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  await screen.findByRole("heading", { name: taskFlow.complete });
  expect(screen.queryByText(KORA_ACTION_COPY.noneLeft)).toBeNull();
  screen.getByRole("button", { name: taskFlow.done });
});

test("offers more reviews on a completed task while there are some, reviewing them in the task's panel", async () => {
  kora.moreAvailable = true;
  renderTask(completedAction());
  await screen.findByText(SENTENCE);
  fireEvent.click(
    await screen.findByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  await extraReviewShown();
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test("drops the offer of more reviews when none is left after all, staying on the task", async () => {
  kora.moreAvailable = true;
  kora.moreLeft = false;
  renderTask(completedAction());
  fireEvent.click(
    await screen.findByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  await waitFor(() =>
    expect(
      screen.queryByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
    ).toBeNull(),
  );
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test("says so when more reviews don't start, and stays on the task", async () => {
  kora.moreAvailable = true;
  kora.moreRefused = true;
  renderTask(completedAction());
  fireEvent.click(
    await screen.findByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  expect((await screen.findByRole("alert")).textContent).toBe(GENERIC_FAILURE);
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test("offers no start when the member can't complete the action", () => {
  renderTask(
    makeAction({
      taskKind: "kora_review",
      viewer: makeViewer({ canComplete: false }),
    }),
  );
  expect(screen.queryByRole("button", { name: taskFlow.begin })).toBeNull();
  expect(screen.queryByRole("button", { name: withdrawFromAction })).toBeNull();
});

const hideToggle = () =>
  screen.findByRole("checkbox", { name: outputFieldPublicToggle.hidePublicly });

async function finishReview() {
  kora.phase = KoraReviewPhase.Finished;
  renderTask(action);
  await begin();
  await screen.findByText(SENTENCE);
}

test("shows the output on the completion screen, and hides it from others when the member ticks the box", async () => {
  await finishReview();
  const toggle = await hideToggle();
  expect((toggle as HTMLInputElement).checked).toBe(false);

  fireEvent.click(toggle);
  await waitFor(() => expect(kora.shares).toEqual([{ sharePublicly: false }]));
  await waitFor(() => expect((toggle as HTMLInputElement).checked).toBe(true));
});

test("shows a kept-private output on the completion screen, and shares it again", async () => {
  kora.sharePublicly = false;
  await finishReview();
  const toggle = await hideToggle();
  expect((toggle as HTMLInputElement).checked).toBe(true);

  fireEvent.click(toggle);
  await waitFor(() => expect(kora.shares).toEqual([{ sharePublicly: true }]));
});

test("says so when the share choice doesn't save", async () => {
  kora.shareRefused = true;
  await finishReview();
  fireEvent.click(await hideToggle());
  expect((await screen.findByRole("alert")).textContent).toBe(GENERIC_FAILURE);
  expect(((await hideToggle()) as HTMLInputElement).checked).toBe(false);
});

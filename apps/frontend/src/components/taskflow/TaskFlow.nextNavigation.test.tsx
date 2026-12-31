import type { ActionDto } from "@alliance/shared/client";
import { taskFlow, taskFlowFallbackTitle } from "@alliance/shared/lib/copy";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { END_CARD_NAME } from "@alliance/shared/lib/useNextTask";
import { QueryClient } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it, jest, onTestFinished } from "bun:test";
import { useLocation } from "react-router";
import ActionTaskPanelForm from "../ActionTaskPanelForm";
import { nextAction, nextButton } from "./TaskFlow.next.testing";
import { noCard, scoredSchema } from "./TaskFlow.preview.testing";
import {
  action,
  holdSourceAnswers,
  holdTaskList,
  serveTaskFlow,
  setHistoryStatus,
  setNextForm,
  setServedTasks,
} from "./TaskFlow.server.testing";
import {
  CLOSE_TIMEOUT,
  navigate,
  navModes,
  press,
  renderFlow,
  submitFlow,
} from "./TaskFlow.testing";

declare const happyDOM: {
  setViewport: (viewport: { width: number }) => void;
};

serveTaskFlow();

function TaskPage({ onCompleteAction }: { onCompleteAction: () => void }) {
  const shown = useLocation().pathname === "/actions/2" ? nextAction : action;
  return (
    <ActionTaskPanelForm
      key={shown.id}
      taskFormId={shown.taskFormId ?? 9}
      onCompleteAction={onCompleteAction}
      onFormStarted={() => {}}
      onDeadlinePassed={() => {}}
      action={shown}
    />
  );
}

it("goes straight into the next task's first screen, the panel staying up", async () => {
  setServedTasks([action, nextAction]);
  const onCompleteAction = jest.fn();
  renderFlow({ page: <TaskPage onCompleteAction={onCompleteAction} /> });
  await submitFlow();

  fireEvent.click(await nextButton(nextAction.name));

  await screen.findByText(/^at \/actions\/2 /, {}, { timeout: CLOSE_TIMEOUT });
  expect(onCompleteAction).toHaveBeenCalledTimes(1);
  expect(
    await screen.findByRole(
      "heading",
      { name: taskFlowFallbackTitle.reading },
      { timeout: CLOSE_TIMEOUT },
    ),
  ).toBeTruthy();
  expect(navModes).toEqual(["nav expanded", "nav collapsed"]);
});

it.each([
  ["its X", async () => press(taskFlow.closeTask)],
  ["Back on its first screen", async () => press(taskFlow.back)],
])(
  "closes a task it went into back to the tasks page with %s, not to that task's page",
  async (_control, leave) => {
    await goIntoNext();

    await leave();

    expect(
      await screen.findByText("Tasks home", {}, { timeout: CLOSE_TIMEOUT }),
    ).toBeTruthy();
  },
);

it.each([
  [
    "its X",
    () => screen.getByRole("button", { name: taskFlow.closeTask }).click(),
  ],
  [
    "Escape",
    () => void fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" }),
  ],
])(
  "closes the completion screen of a task it went into back to the tasks page with %s",
  async (_control, close) => {
    setServedTasks([action, nextAction]);
    renderFlow({ page: <TaskPage onCompleteAction={() => {}} /> });
    await submitFlow();
    fireEvent.click(await nextButton(nextAction.name));
    await screen.findByText(
      /^at \/actions\/2 /,
      {},
      { timeout: CLOSE_TIMEOUT },
    );
    fireEvent.click(await screen.findByRole("button", { name: taskFlow.next }));
    fireEvent.change(
      await screen.findByRole("textbox", { name: /First impression/ }),
      { target: { value: "Helpful" } },
    );
    fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
    fireEvent.click(
      await screen.findByRole("button", { name: taskFlow.submit }),
    );
    await screen.findByRole("heading", { name: taskFlow.complete });

    act(close);

    expect(
      await screen.findByText("Tasks home", {}, { timeout: CLOSE_TIMEOUT }),
    ).toBeTruthy();
  },
);

/** Swipes from the first task into the second, stopping on its first screen. */
const goIntoNext = async () => {
  setServedTasks([action, nextAction]);
  renderFlow({ page: <TaskPage onCompleteAction={() => {}} /> });
  await submitFlow();
  fireEvent.click(await nextButton(nextAction.name));
  await screen.findByRole(
    "heading",
    { name: taskFlowFallbackTitle.reading },
    { timeout: CLOSE_TIMEOUT },
  );
};

it("stays where the member went while a task it went into was closing", async () => {
  await goIntoNext();
  press(taskFlow.closeTask);
  act(() => navigate("/forum"));
  await screen.findByText("Forum");
  await pastRise();
  expect(screen.getByText("Forum")).toBeTruthy();
});

it("closes a task it went into back to the tasks page after the member left it and came back", async () => {
  await goIntoNext();
  act(() => navigate("/forum"));
  await screen.findByText("Forum");
  act(() => navigate(-1));
  await screen.findByRole(
    "heading",
    { name: taskFlowFallbackTitle.reading },
    { timeout: CLOSE_TIMEOUT },
  );
  press(taskFlow.closeTask);
  expect(
    await screen.findByText("Tasks home", {}, { timeout: CLOSE_TIMEOUT }),
  ).toBeTruthy();
});

const swipe = (card: HTMLElement, dy: number) => {
  fireEvent.pointerDown(card, { clientY: 600, button: 0, isPrimary: true });
  fireEvent.pointerMove(card, { clientY: 600 + dy, isPrimary: true });
  fireEvent.pointerUp(card, { clientY: 600 + dy, isPrimary: true });
};

const narrowScreen = () => {
  const width = window.innerWidth;
  onTestFinished(() => happyDOM.setViewport({ width }));
  happyDOM.setViewport({ width: 390 });
};
/** Past the card's whole rise, in which a tap or swipe that worked has navigated. */
const pastRise = () => act(() => new Promise((r) => setTimeout(r, 1000)));
const endCard = () => screen.findByRole("button", { name: END_CARD_NAME });

it("goes into the next task on a swipe up, and not on a short drag", async () => {
  narrowScreen();
  setServedTasks([action, nextAction]);
  renderFlow({ page: <TaskPage onCompleteAction={() => {}} /> });
  await submitFlow();
  const card = await nextButton(nextAction.name);

  swipe(card, -20);
  // The click a browser sends as the drag ends.
  fireEvent.click(card);
  await pastRise();
  expect(screen.queryByText(/^at \/actions\/2 /)).toBeNull();

  swipe(card, -80);
  await screen.findByText(/^at \/actions\/2 /, {}, { timeout: CLOSE_TIMEOUT });
});

it("goes back to the tasks page on a swipe up with no task left", async () => {
  narrowScreen();
  setServedTasks([action]);
  renderFlow();
  await submitFlow();
  swipe(await endCard(), -80);
  await screen.findByText("Tasks home", {}, { timeout: CLOSE_TIMEOUT });
});

it("takes no swipe on a wide screen", async () => {
  setServedTasks([action, nextAction]);
  renderFlow();
  await submitFlow();
  swipe(await nextButton(nextAction.name), -80);
  await pastRise();
  expect(screen.queryByText(/^at \/actions\/2 /)).toBeNull();
});

it("wiggles the card on a wide screen too", async () => {
  const bob = jest.spyOn(Element.prototype, "animate");
  setServedTasks([action, nextAction]);
  renderFlow();
  await submitFlow();
  await nextButton(nextAction.name);
  await waitFor(() =>
    expect(bob).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ iterations: Infinity }),
    ),
  );
  bob.mockRestore();
});

it("puts the screen back, hint and all, when a task arrives mid-drag on the last card", async () => {
  narrowScreen();
  setServedTasks([action]);
  const queryClient = new QueryClient();
  renderFlow({ queryClient });
  await submitFlow();
  const card = await endCard();
  const heading = screen.getByRole("heading", { name: taskFlow.complete });
  const moved = () => heading.closest('[style*="translateY(-120px)"]');
  fireEvent.pointerDown(card, { clientY: 600, button: 0, isPrimary: true });
  fireEvent.pointerMove(card, { clientY: 480, isPrimary: true });
  expect(moved()).not.toBeNull();

  const bob = jest.spyOn(Element.prototype, "animate");
  setServedTasks([action, nextAction]);
  await act(() =>
    queryClient.invalidateQueries({ queryKey: queryKeys.actions() }),
  );
  await nextButton(nextAction.name);
  expect(heading.isConnected).toBe(true);
  expect(moved()).toBeNull();
  expect(bob).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ iterations: Infinity }),
  );
  bob.mockRestore();
});

it("stays where the member went while the card was rising", async () => {
  setServedTasks([action, nextAction]);
  renderFlow({ page: <TaskPage onCompleteAction={() => {}} /> });
  await submitFlow();
  fireEvent.click(await nextButton(nextAction.name));
  fireEvent.click(screen.getByRole("link", { name: taskFlow.inviteFriend }));
  await screen.findByText("Invites");
  await pastRise();
  expect(screen.getByText("Invites")).toBeTruthy();
});

it("keeps the completion screen mounted as its card arrives", async () => {
  setServedTasks([action]);
  const release = holdTaskList();
  renderFlow();
  await submitFlow();
  const heading = screen.getByRole("heading", { name: taskFlow.complete });
  release();
  await endCard();
  expect(heading.isConnected).toBe(true);
});

it("doesn't go into a task dropped from the list while its card was rising", async () => {
  const other = { ...nextAction, id: 3, name: "Call your council" };
  const queryClient = new QueryClient();
  const list = (task: ActionDto) => {
    setServedTasks([action, task]);
    return act(() =>
      queryClient.invalidateQueries({ queryKey: queryKeys.actions() }),
    );
  };
  setServedTasks([action, other]);
  renderFlow({ queryClient });
  await submitFlow();
  await nextButton(other.name);
  await list(nextAction);
  fireEvent.click(await nextButton(nextAction.name));

  // Loaded before, so its card takes over at once.
  await list(other);
  await nextButton(other.name);
  await pastRise();
  expect(screen.getByRole("heading", { name: taskFlow.complete })).toBeTruthy();
  expect(screen.getByText(/^at \/actions\/1 /)).toBeTruthy();
});

it("goes nowhere on a swipe let go after the page beneath started loading again", async () => {
  narrowScreen();
  setServedTasks([action, nextAction]);
  setNextForm(12, scoredSchema);
  setHistoryStatus(500);
  renderFlow();
  await submitFlow();
  const card = await nextButton(nextAction.name);
  fireEvent.pointerDown(card, { clientY: 600, button: 0, isPrimary: true });
  fireEvent.pointerMove(card, { clientY: 500, isPrimary: true });

  const release = holdSourceAnswers();
  act(() => void window.dispatchEvent(new Event("visibilitychange")));
  await waitFor(noCard);
  fireEvent.pointerUp(card, { clientY: 500, isPrimary: true });
  await pastRise();
  expect(screen.queryByText(/^at \/actions\/2 /)).toBeNull();
  release();
});

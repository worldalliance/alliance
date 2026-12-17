import {
  taskFlow,
  taskFlowFallbackTitle,
  withdrawalOptions,
  withdrawFromAction,
} from "@alliance/shared/lib/copy";
import { act, fireEvent, screen } from "@testing-library/react";
import { useLocation } from "react-router";
import ActionTaskPanelForm from "../ActionTaskPanelForm";
import { nextAction, nextButton } from "./TaskFlow.next.testing";
import {
  action,
  serveTaskFlow,
  setServedTasks,
} from "./TaskFlow.server.testing";
import {
  CLOSE_TIMEOUT,
  navModes,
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
      onAbandonAction={() => {}}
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

const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));

it.each([
  ["its X", async () => press(taskFlow.closeTask)],
  ["Back on its first screen", async () => press(taskFlow.back)],
  [
    "withdrawing",
    async () => {
      press(withdrawFromAction);
      await screen.findByRole("heading", { name: withdrawalOptions });
      fireEvent.click(screen.getByRole("button", { name: /more than/ }));
      press("Withdraw");
    },
  ],
])(
  "closes a task it went into back to the tasks page with %s, not to that task's page",
  async (_control, leave) => {
    setServedTasks([action, nextAction]);
    renderFlow({ page: <TaskPage onCompleteAction={() => {}} /> });
    await submitFlow();
    fireEvent.click(await nextButton(nextAction.name));
    await screen.findByRole(
      "heading",
      { name: taskFlowFallbackTitle.reading },
      { timeout: CLOSE_TIMEOUT },
    );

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

const swipe = (card: HTMLElement, dy: number) => {
  fireEvent.pointerDown(card, { clientY: 600, button: 0, isPrimary: true });
  fireEvent.pointerMove(card, { clientY: 600 + dy, isPrimary: true });
  fireEvent.pointerUp(card, { clientY: 600 + dy, isPrimary: true });
};

it("goes into the next task on a swipe up, and not on a short drag", async () => {
  happyDOM.setViewport({ width: 390 });
  try {
    setServedTasks([action, nextAction]);
    renderFlow({ page: <TaskPage onCompleteAction={() => {}} /> });
    await submitFlow();
    const card = await nextButton(nextAction.name);

    swipe(card, -20);
    // The click a browser sends as the drag ends.
    fireEvent.click(card);
    await act(() => new Promise((r) => setTimeout(r, 1000)));
    expect(screen.queryByText(/^at \/actions\/2 /)).toBeNull();

    swipe(card, -80);
    await screen.findByText(
      /^at \/actions\/2 /,
      {},
      { timeout: CLOSE_TIMEOUT },
    );
  } finally {
    happyDOM.setViewport({ width: 1024 });
  }
});

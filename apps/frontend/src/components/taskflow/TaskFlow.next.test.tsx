import { actionsQuery } from "@alliance/shared/lib/actionsListPage";
import {
  taskFlow,
  taskFlowFallbackTitle,
  withdrawalOptions,
  withdrawFromAction,
} from "@alliance/shared/lib/copy";
import {
  KORA_INTRO_PAGES,
  koraIntroSeenKey,
} from "@alliance/shared/lib/koraIntro";
import { makeAction, makeViewer } from "@alliance/shared/lib/testFixtures";
import { END_CARD_NAME } from "@alliance/shared/lib/useNextTask";
import { QueryClient } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { useLocation } from "react-router";
import { testAuthUser } from "../../stories/testData";
import ActionTaskPanelForm from "../ActionTaskPanelForm";
import {
  action,
  allowForm,
  holdActionDetails,
  holdForm,
  holdTaskList,
  holdVisibilityContext,
  refuseForm,
  requestedTaskList,
  serveTaskFlow,
  setServedSchema,
  setServedTasks,
  setTaskListStatus,
  taskSchema,
} from "./TaskFlow.server.testing";
import {
  CLOSE_TIMEOUT,
  navModes,
  openFirstQuestionScreen,
  renderFlow,
  submitFlow,
} from "./TaskFlow.testing";

declare const happyDOM: {
  setViewport: (viewport: { width: number }) => void;
};

serveTaskFlow();

const nextAction = makeAction({
  id: 2,
  name: "Write to your MP",
  priority: 1,
  taskFormId: 12,
});
const laterAction = makeAction({
  id: 3,
  name: "Share the petition",
  taskFormId: 13,
});
const koraAction = makeAction({
  id: 4,
  name: "Review chatbot transcripts",
  priority: 1,
  taskKind: "kora_review",
  taskFormId: null,
});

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

const nextButton = (name: string) =>
  screen.findByRole("button", { name: `${taskFlow.nextTask}: ${name}` });

it("offers the task the tasks page lists first, leaving invites to the header", async () => {
  setServedTasks([laterAction, action, nextAction]);
  renderFlow();
  await submitFlow();

  expect(await nextButton(nextAction.name)).toBeTruthy();
  expect(
    screen.getAllByRole("button", { name: taskFlow.closeTask }),
  ).toHaveLength(1);
  expect(
    screen.getAllByRole("button", { name: taskFlow.inviteFriend }),
  ).toHaveLength(1);
});

it("tells screen readers what the card shows besides the title", async () => {
  setServedTasks([
    action,
    makeAction({
      ...nextAction,
      viewer: makeViewer({ optional: true }),
      timeEstimate: 15,
    }),
  ]);
  renderFlow();
  await submitFlow();

  const card = await nextButton(nextAction.name);
  const description = document.getElementById(
    card.getAttribute("aria-describedby") ?? "",
  );
  expect(description?.textContent).toBe("15 minutes. 1 optional task left");
});

const cityPageSchema = {
  ...taskSchema,
  pages: [
    ...taskSchema.pages,
    {
      id: "p4",
      visibleIfFormula: {
        conditions: { c1: { kind: "userHasCity", userHasCity: true } },
        formula: "c1",
      },
      fields: [{ id: "h3", type: "display", kind: "header", text: "City" }],
    },
  ],
};

it("offers the next task only once the page beneath the card has read the member's values its form's conditions use", async () => {
  setServedTasks([action, nextAction]);
  const releaseForm = holdForm(12);
  renderFlow();
  await openFirstQuestionScreen();
  setServedSchema(cityPageSchema);
  releaseForm();
  const releaseValues = holdVisibilityContext();
  fireEvent.change(screen.getByRole("textbox", { name: /First impression/ }), {
    target: { value: "Helpful" },
  });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.submit }));
  await screen.findByRole("heading", { name: taskFlow.complete });

  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(
    screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
  ).toBeNull();
  releaseValues();
  expect(await nextButton(nextAction.name)).toBeTruthy();
});

it("says nothing of what's next until the task list has loaded", async () => {
  setServedTasks([action, nextAction]);
  const release = holdTaskList();
  renderFlow();
  await submitFlow();

  await screen.findByRole("heading", { name: taskFlow.complete });
  expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
  expect(
    screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
  ).toBeNull();

  release();
  expect(await nextButton(nextAction.name)).toBeTruthy();
});

it("picks from the task list as it loads when the flow opens, not as cached before", async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  });
  setServedTasks([action]);
  await queryClient.prefetchQuery(actionsQuery);
  setServedTasks([action, nextAction]);
  const release = holdTaskList();
  renderFlow({ queryClient });
  await submitFlow();

  await screen.findByRole("heading", { name: taskFlow.complete });
  expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
  release();
  expect(await nextButton(nextAction.name)).toBeTruthy();
});

it("offers the next task only once its form has loaded, so a swipe finds its page ready", async () => {
  setServedTasks([action, nextAction]);
  const release = holdForm(12);
  renderFlow();
  await submitFlow();

  await screen.findByRole("heading", { name: taskFlow.complete });
  expect(
    screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
  ).toBeNull();
  expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
  release();
  expect(await nextButton(nextAction.name)).toBeTruthy();
});

it("offers a Kora review next only once its details have loaded, as its intro needs them", async () => {
  setServedTasks([action, koraAction]);
  const release = holdActionDetails(koraAction.id);
  renderFlow();
  await submitFlow();

  await screen.findByRole("heading", { name: taskFlow.complete });
  expect(
    screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
  ).toBeNull();
  release();
  expect(await nextButton(koraAction.name)).toBeTruthy();
});

const withoutRetries = () =>
  new QueryClient({ defaultOptions: { queries: { retry: false } } });

const answerAndSubmit = async () => {
  fireEvent.change(screen.getByRole("textbox", { name: /First impression/ }), {
    target: { value: "Helpful" },
  });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.submit }));
  await screen.findByRole("heading", { name: taskFlow.complete });
};

const settle = () => act(() => new Promise((r) => setTimeout(r, 300)));

it("offers nothing, not even its old buttons, when the task list can't load, until a later load succeeds", async () => {
  setServedTasks([action, nextAction]);
  setTaskListStatus(500);
  const queryClient = withoutRetries();
  renderFlow({ queryClient });
  await submitFlow();

  // Once as the flow opens, and once as the task completes.
  await waitFor(() =>
    expect(
      queryClient.getQueryState(actionsQuery.queryKey)?.errorUpdateCount,
    ).toBeGreaterThanOrEqual(2),
  );
  expect(
    screen.getAllByRole("button", { name: taskFlow.closeTask }),
  ).toHaveLength(1);
  expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();

  setTaskListStatus(200);
  await act(() => queryClient.refetchQueries(actionsQuery));
  expect(await nextButton(nextAction.name)).toBeTruthy();
});

it("doesn't say all tasks are done from a cached list when the reload fails", async () => {
  const queryClient = withoutRetries();
  setServedTasks([action]);
  await queryClient.prefetchQuery(actionsQuery);
  setServedTasks([action, nextAction]);
  setTaskListStatus(500);
  renderFlow({ queryClient });
  await submitFlow();

  await settle();
  expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
});

it("offers a task assigned while the member worked on the last one", async () => {
  setServedTasks([action]);
  renderFlow();
  await openFirstQuestionScreen();
  await settle();
  setServedTasks([action, nextAction]);
  fireEvent.change(screen.getByRole("textbox", { name: /First impression/ }), {
    target: { value: "Helpful" },
  });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.submit }));

  expect(await nextButton(nextAction.name)).toBeTruthy();
  expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
});

it("doesn't say all tasks are done from a list asked for before the task was completed", async () => {
  setServedTasks([action]);
  const release = holdTaskList();
  renderFlow();
  await openFirstQuestionScreen();
  await waitFor(() => expect(requestedTaskList()).toBe(true));
  setServedTasks([action, nextAction]);
  await answerAndSubmit();
  await settle();
  release();

  expect(await nextButton(nextAction.name)).toBeTruthy();
  expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
});

it("replaces an offered task the list no longer has", async () => {
  setServedTasks([action, nextAction, laterAction]);
  const queryClient = withoutRetries();
  renderFlow({ queryClient });
  await submitFlow();
  await nextButton(nextAction.name);

  setServedTasks([action, laterAction]);
  await act(() => queryClient.refetchQueries(actionsQuery));
  expect(await nextButton(laterAction.name)).toBeTruthy();
});

it("keeps the offered task when another comes before it", async () => {
  setServedTasks([action, laterAction]);
  const queryClient = withoutRetries();
  renderFlow({ queryClient });
  await submitFlow();
  await nextButton(laterAction.name);

  setServedTasks([action, nextAction, laterAction]);
  await act(() => queryClient.refetchQueries(actionsQuery));
  expect(await nextButton(laterAction.name)).toBeTruthy();
});

it("offers a task assigned after all were said to be done", async () => {
  setServedTasks([action]);
  const queryClient = withoutRetries();
  renderFlow({ queryClient });
  await submitFlow();
  await screen.findByRole("button", { name: END_CARD_NAME });

  setServedTasks([action, nextAction]);
  await act(() => queryClient.refetchQueries(actionsQuery));
  expect(await nextButton(nextAction.name)).toBeTruthy();
  expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
});

it("loads a next task's form again on completion when it failed before", async () => {
  setServedTasks([action, nextAction]);
  const refusals = refuseForm(12);
  renderFlow({ queryClient: withoutRetries() });
  await openFirstQuestionScreen();
  await waitFor(() => expect(refusals()).toBe(1));
  allowForm();
  await answerAndSubmit();

  expect(await nextButton(nextAction.name)).toBeTruthy();
});

it("doesn't offer a task whose form can't load, nor keep asking for it", async () => {
  setServedTasks([action, nextAction]);
  const refusals = refuseForm(12);
  renderFlow({ queryClient: withoutRetries() });
  await submitFlow();

  await settle();
  expect(refusals()).toBe(2);
  expect(
    screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
  ).toBeNull();
});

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

it("shows the next task only on the success screen", async () => {
  setServedTasks([action, nextAction]);
  renderFlow();
  await openFirstQuestionScreen();
  await waitFor(() => expect(requestedTaskList()).toBe(true));
  expect(
    screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
  ).toBeNull();
});

it("offers the way back home when no other task waits", async () => {
  setServedTasks([action]);
  renderFlow();
  await submitFlow();

  const card = await screen.findByRole("button", {
    name: "All tasks completed. Exit",
  });
  expect(card.textContent).toBe("All tasks completedExit");
  expect(
    screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
  ).toBeNull();
});

it("hangs a Kora review's intro below its card", async () => {
  setServedTasks([action, koraAction]);
  renderFlow();
  await submitFlow();

  await nextButton(koraAction.name);
  expect(await screen.findByText(KORA_INTRO_PAGES[0].title)).toBeTruthy();
});

it("hangs a Kora review's loading page below its card once its intro is seen", async () => {
  setServedTasks([action, koraAction]);
  renderFlow();
  localStorage.setItem(
    koraIntroSeenKey.member({
      userId: testAuthUser.id,
      actionId: koraAction.id,
    }),
    "true",
  );
  await submitFlow();

  await nextButton(koraAction.name);
  expect(screen.queryByText(KORA_INTRO_PAGES[0].title)).toBeNull();
});

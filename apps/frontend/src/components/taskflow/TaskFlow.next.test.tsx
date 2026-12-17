import { actionsQuery } from "@alliance/shared/lib/actionsListPage";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  KORA_INTRO_PAGES,
  koraIntroSeenKey,
} from "@alliance/shared/lib/koraIntro";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { makeAction, makeViewer } from "@alliance/shared/lib/testFixtures";
import { END_CARD_NAME } from "@alliance/shared/lib/useNextTask";
import { QueryClient } from "@tanstack/react-query";
import { act, screen, waitFor } from "@testing-library/react";
import { testAuthUser } from "../../stories/testData";
import ActionTaskPanelForm from "../ActionTaskPanelForm";
import {
  nextAction,
  nextButton,
  settle,
  withoutRetries,
} from "./TaskFlow.next.testing";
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
  answerAndSubmit,
  openFirstQuestionScreen,
  renderFlow,
  submitFlow,
} from "./TaskFlow.testing";

serveTaskFlow();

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

it("offers the task the tasks page lists first, leaving invites to the header", async () => {
  setServedTasks([laterAction, action, nextAction]);
  renderFlow();
  await submitFlow();

  const card = await nextButton(nextAction.name);
  expect(card.closest("[data-reveals-below]")).toBeNull();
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
  await answerAndSubmit();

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
  expect(screen.queryByText("View tasks")).toBeNull();
  expect(
    screen.getAllByRole("button", { name: taskFlow.inviteFriend }),
  ).toHaveLength(1);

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

it("offers a task from the cached list when the reload fails", async () => {
  const queryClient = withoutRetries();
  setServedTasks([action, nextAction]);
  await queryClient.prefetchQuery(actionsQuery);
  setTaskListStatus(500);
  renderFlow({ queryClient });
  await submitFlow();

  expect(await nextButton(nextAction.name)).toBeTruthy();
});

it.each([
  { reload: "is still loading", status: 200 },
  { reload: "fails", status: 500 },
])(
  "doesn't say all tasks are done from a list that loaded in the millisecond the task was completed, while the reload $reload",
  async ({ status }) => {
    const queryClient = withoutRetries();
    setServedTasks([action]);
    renderFlow({ queryClient });
    await openFirstQuestionScreen();
    await settle();
    const loadedAt = queryClient.getQueryState(
      actionsQuery.queryKey,
    )!.dataUpdatedAt;
    const clock = jest.spyOn(Date, "now").mockReturnValue(loadedAt);
    try {
      setServedTasks([action, nextAction]);
      setTaskListStatus(status);
      const release = holdTaskList();
      await answerAndSubmit();
      if (status !== 200) release();
      await settle();
      expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();

      setTaskListStatus(200);
      release();
      if (status !== 200) {
        await act(() => queryClient.refetchQueries(actionsQuery));
      }
      expect(await nextButton(nextAction.name)).toBeTruthy();
    } finally {
      clock.mockRestore();
    }
  },
);

it("loads no next task for a flow that isn't open, however much is cached", async () => {
  const queryClient = withoutRetries();
  setServedTasks([action, nextAction]);
  await queryClient.prefetchQuery(actionsQuery);
  renderFlow({ queryClient });
  await screen.findByRole("button", { name: taskFlow.begin });
  await settle();
  expect(queryClient.getQueryState(queryKeys.action(2))).toBeUndefined();
  expect(queryClient.getQueryState(queryKeys.taskForm(12))).toBeUndefined();
});

it("offers a task assigned while the member worked on the last one", async () => {
  setServedTasks([action]);
  renderFlow();
  await openFirstQuestionScreen();
  await settle();
  setServedTasks([action, nextAction]);
  await answerAndSubmit();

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
  await settle();
  expect(await nextButton(laterAction.name)).toBeTruthy();
});

it("offers a more urgent task assigned while the member worked, not the one listed as the flow opened", async () => {
  setServedTasks([action, laterAction]);
  const queryClient = withoutRetries();
  renderFlow({ queryClient });
  await openFirstQuestionScreen();
  await settle();
  setServedTasks([action, nextAction, laterAction]);
  await answerAndSubmit();

  const first = await screen.findByRole("button", {
    name: new RegExp(taskFlow.nextTask),
  });
  expect(first.getAttribute("aria-label")).toContain(nextAction.name);
});

it("picks nothing for a member who finishes a public task", async () => {
  setServedTasks([action]);
  renderFlow({
    page: (
      <ActionTaskPanelForm
        publicAction
        redirectOnComplete={false}
        taskFormId={9}
        onCompleteAction={() => {}}
        onFormStarted={() => {}}
        onDeadlinePassed={() => {}}
        action={action}
      />
    ),
  });
  await submitFlow();
  await settle();
  expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
  expect(requestedTaskList()).toBe(false);
});

it("counts the optional tasks of the latest list while it keeps the offered task", async () => {
  const optional = { viewer: makeViewer({ optional: true }) };
  setServedTasks([
    action,
    nextAction,
    makeAction({ ...laterAction, ...optional }),
  ]);
  const queryClient = withoutRetries();
  renderFlow({ queryClient });
  await submitFlow();
  const card = await nextButton(nextAction.name);
  const description = () =>
    document.getElementById(card.getAttribute("aria-describedby") ?? "")
      ?.textContent;
  const counts = () => screen.queryAllByText(/optional tasks? left/).length;
  expect(description()).toBe("1 optional task left");
  expect(counts()).toBe(2);

  setServedTasks([action, nextAction]);
  await act(() => queryClient.refetchQueries(actionsQuery));
  await waitFor(() => expect(description()).toBe(""));
  expect(counts()).toBe(0);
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
  // Clears the panel's background, so the app's own top bar shows above the tasks page.
  expect(card.closest("[data-reveals-below]")).not.toBeNull();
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

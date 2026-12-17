import { serializeStoredFormDraft } from "@alliance/shared/forms/formDrafts";
import { sourceAnswersLoadFailed, taskFlow } from "@alliance/shared/lib/copy";
import { koraIntroSeenKey } from "@alliance/shared/lib/koraIntro";
import { makeAction } from "@alliance/shared/lib/testFixtures";
import { nextTaskName } from "@alliance/shared/lib/useNextTask";
import { QueryClient } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useLocation } from "react-router";
import { testAuthUser } from "../../stories/testData";
import ActionTaskPanelForm from "../ActionTaskPanelForm";
import { KORA_INTRO_LOAD_FAILED } from "../KoraActionIntro";
import {
  action,
  DraftSource,
  draftWasRequested,
  holdDraft,
  holdSourceAnswers,
  holdValidators,
  holdVisibilityContext,
  refuseVisibilityContext,
  serveTaskFlow,
  setHistoryStatus,
  setNextForm,
  setServedTasks,
  taskSchema,
} from "./TaskFlow.server.testing";
import {
  CLOSE_TIMEOUT,
  openFirstQuestionScreen,
  renderFlow,
  submitFlow,
} from "./TaskFlow.testing";

serveTaskFlow();

const FORM_ID = 12;
const next = makeAction({
  id: 2,
  name: "Write to your MP",
  taskFormId: FORM_ID,
});
const card = () =>
  screen.findByRole("button", {
    name: nextTaskName({ action: next, optionalLeft: 0 }),
  });

const noCard = () =>
  expect(
    screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
  ).toBeNull();
const pause = (ms: number) =>
  act(() => new Promise((resolve) => setTimeout(resolve, ms)));

/** The panel of whichever of the two tasks the route shows. */
function TaskPage() {
  const shown = useLocation().pathname === "/actions/2" ? next : action;
  return (
    <ActionTaskPanelForm
      key={shown.id}
      taskFormId={shown.taskFormId ?? 9}
      onCompleteAction={() => {}}
      onFormStarted={() => {}}
      onDeadlinePassed={() => {}}
      action={shown}
    />
  );
}

const header = (text: string) => ({
  id: `h-${text}`,
  type: "display",
  kind: "header",
  text,
});
/** A form whose first page only a member with a completed action sees. */
const afterOneSchema = {
  pages: [
    {
      id: "n1",
      visibleIfFormula: {
        conditions: {
          c1: { kind: "completedActionCount", atLeast: 1 },
        },
        formula: "c1",
      },
      fields: [header("For returning members")],
    },
    { id: "n2", fields: [header("For everyone")] },
  ],
  outputViews: [],
};

it("draws the first page the member's values show after the task they completed, waiting for those values", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, afterOneSchema);
  renderFlow();
  await openFirstQuestionScreen();
  fireEvent.change(screen.getByRole("textbox", { name: /First impression/ }), {
    target: { value: "Helpful" },
  });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  const submit = await screen.findByRole("button", { name: taskFlow.submit });
  const release = holdVisibilityContext();
  fireEvent.click(submit);
  await screen.findByRole("heading", { name: taskFlow.complete });
  await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
  expect(
    screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
  ).toBeNull();

  release();
  await card();
  expect(screen.getByText("For returning members")).toBeTruthy();
  expect(screen.queryByText("For everyone")).toBeNull();
});

it("draws the saved screen with the member's saved answers, leaving both as they were", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, taskSchema);
  renderFlow();
  const draftKey = `form:${FORM_ID}:${FORM_ID}`;
  const draft = serializeStoredFormDraft({
    formData: { a: "Saved words" },
    publicAnswers: {},
    currentPageIndex: 1,
    syncedUpdatedAt: null,
    edited: true,
  });
  localStorage.setItem(draftKey, draft);
  localStorage.setItem(`taskflow-step:${FORM_ID}`, "3:1");
  await submitFlow();
  await card();

  expect(screen.getByDisplayValue("Saved words")).toBeTruthy();
  expect(localStorage.getItem(draftKey)).toBe(draft);
  expect(localStorage.getItem(`taskflow-step:${FORM_ID}`)).toBe("3:1");
});

it("doesn't mark a Kora review's intro as seen when it has no page to draw", async () => {
  const kora = { ...next, taskKind: "kora_review" as const };
  setServedTasks([action, kora]);
  setNextForm(FORM_ID, {
    pages: [
      {
        id: "k1",
        visibleIfFormula: {
          conditions: { c1: { kind: "userHasCity", userHasCity: false } },
          formula: "c1",
        },
        fields: [header("Intro for members without a city")],
      },
    ],
    outputViews: [],
  });
  renderFlow();
  await submitFlow();
  await card();

  expect(
    localStorage.getItem(
      koraIntroSeenKey.member({ userId: testAuthUser.id, actionId: kora.id }),
    ),
  ).toBeNull();
});

it("draws the notice an unreadable Kora intro opens on", async () => {
  setServedTasks([action, { ...next, taskKind: "kora_review" }]);
  setNextForm(FORM_ID, { pages: "from a newer server" });
  renderFlow();
  await submitFlow();
  await card();
  expect(screen.getByText(KORA_INTRO_LOAD_FAILED)).toBeTruthy();
});

it("offers no card onto a form whose conditions can't load", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, afterOneSchema);
  refuseVisibilityContext();
  renderFlow();
  await submitFlow();
  await pause(300);
  noCard();
});

it("offers no card onto a form this build can't read", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, { pages: "from a newer server" });
  renderFlow();
  await submitFlow();
  await pause(300);
  noCard();
});

/** A form whose first page shows a value from the member's answers to form 50. */
const scoredSchema = {
  variables: [
    {
      name: "v",
      inputs: {
        s: { kind: "sourceField", fieldId: "score", sourceFormId: 50 },
      },
      formula: "0",
    },
  ],
  pages: [{ id: "n1", fields: [header("You scored #{v}")] }],
  outputViews: [],
};

it("waits for the answers the next form's variables read", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, scoredSchema);
  const release = holdSourceAnswers();
  renderFlow();
  await submitFlow();
  await pause(300);
  noCard();

  release();
  await card();
  expect(screen.queryByText(/#\{v\}/)).toBeNull();
});

it("draws the notice the next form opens on when those answers can't load", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, scoredSchema);
  setHistoryStatus(500);
  renderFlow();
  await submitFlow();
  await card();
  expect(screen.getByText(sourceAnswersLoadFailed)).toBeTruthy();
  expect(screen.queryByText(/#\{v\}/)).toBeNull();
});

it("shows the answers a guest visit left, as the next form does", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, { pages: [taskSchema.pages[1]], outputViews: [] });
  holdDraft({
    source: DraftSource.Guest,
    formId: FORM_ID,
    answers: { a: "Said as a guest" },
  })();
  renderFlow();
  await submitFlow();
  await card();
  expect(screen.getByDisplayValue("Said as a guest")).toBeTruthy();
});

const otherDeviceDraft = {
  source: DraftSource.OtherDevice,
  formId: FORM_ID,
  answers: { a: "Saved words" },
  pageIndex: 1,
};

it("opens the next task on the screen its draft was left on, however long the draft takes to load again", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, taskSchema);
  holdDraft(otherDeviceDraft)();
  renderFlow({ page: <TaskPage /> });
  await submitFlow();
  const offered = await card();

  const release = holdDraft(otherDeviceDraft);
  fireEvent.click(offered);
  await screen.findByText(/^at \/actions\/2 /, {}, { timeout: CLOSE_TIMEOUT });
  await pause(300);
  expect(screen.queryByRole("dialog")).toBeNull();

  release();
  const panel = await screen.findByRole(
    "dialog",
    {},
    { timeout: CLOSE_TIMEOUT },
  );
  expect(await within(panel).findByDisplayValue("Saved words")).toBeTruthy();
});

it("waits out a failed draft load that is being tried again", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, taskSchema);
  holdDraft({ ...otherDeviceDraft, status: 503 })();
  renderFlow({
    queryClient: new QueryClient({
      defaultOptions: { queries: { retry: 1, retryDelay: 500 } },
    }),
  });
  await submitFlow();
  await waitFor(() => expect(draftWasRequested()).toBe(true));
  await pause(200);
  noCard();

  holdDraft(otherDeviceDraft)();
  await card();
  expect(screen.getByDisplayValue("Saved words")).toBeTruthy();
});

/** A form whose first page only a member who passes validator 7 sees. */
const validatedSchema = {
  pages: [
    {
      id: "n1",
      visibleIfFormula: {
        conditions: { c1: { kind: "validator", validatorId: 7 } },
        formula: "c1",
      },
      fields: [header("For members who pass")],
    },
    {
      id: "n2",
      fields: [header("For everyone"), header("You scored #{v}")],
    },
  ],
  variables: scoredSchema.variables,
  outputViews: [],
};

it("covers the move with the screen the card showed while the task loads its own inputs again", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, validatedSchema);
  renderFlow({ page: <TaskPage /> });
  await submitFlow();
  const offered = await card();
  const shown = screen.getByText(/^You scored/).textContent;

  const releases = [holdValidators(), holdSourceAnswers()];
  fireEvent.click(offered);
  await screen.findByText(/^at \/actions\/2 /, {}, { timeout: CLOSE_TIMEOUT });
  expect(screen.getByText("For everyone")).toBeTruthy();
  expect(screen.getByText(/^You scored/).textContent).toBe(shown);
  expect(screen.queryByText("For members who pass")).toBeNull();

  for (const release of releases) release();
  expect(
    await screen.findByRole("dialog", {}, { timeout: CLOSE_TIMEOUT }),
  ).toBeTruthy();
});

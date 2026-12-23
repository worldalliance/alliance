import { CustomComponentId } from "@alliance/shared/forms/customComponents";
import { serializeStoredFormDraft } from "@alliance/shared/forms/formDrafts";
import {
  sourceAnswersLoadFailed,
  taskFlow,
  withdrawFromAction,
} from "@alliance/shared/lib/copy";
import { koraIntroSeenKey } from "@alliance/shared/lib/koraIntro";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { makeFormResponse } from "@alliance/shared/lib/testFixtures";
import { QueryClient } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { testAuthUser } from "../../stories/testData";
import { KORA_INTRO_LOAD_FAILED } from "../KoraActionIntro";
import {
  card,
  cityOnlySchema,
  FORM_ID,
  header,
  next,
  noCard,
  otherDeviceDraft,
  pause,
  scoredSchema,
} from "./TaskFlow.preview.testing";
import {
  action,
  draftSaves,
  DraftSource,
  draftWasRequested,
  holdDraft,
  holdMyLocation,
  holdShareLink,
  holdSourceAnswers,
  holdVisibilityContext,
  refuseVisibilityContext,
  serveTaskFlow,
  setHistoryStatus,
  setNextForm,
  setServedTasks,
  SHARE_LINK,
  taskSchema,
} from "./TaskFlow.server.testing";
import {
  openFirstQuestionScreen,
  renderFlow,
  submitFlow,
} from "./TaskFlow.testing";

serveTaskFlow();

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

  expect(screen.getByText(taskFlow.progressSaved)).toBeTruthy();
  expect(screen.getByLabelText(withdrawFromAction)).toBeTruthy();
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
  setNextForm(FORM_ID, {
    pages: [
      {
        id: "p",
        fields: [
          { id: "t", type: "display", kind: "text", text: "Known" },
          { id: "b", type: "display", kind: "hologram" },
        ],
      },
    ],
    outputViews: [],
  });
  renderFlow();
  await submitFlow();
  await card();
  expect(screen.getByText(KORA_INTRO_LOAD_FAILED)).toBeTruthy();
  expect(screen.queryByText("Known")).toBeNull();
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

it("waits for a guest visit's answers, then draws them", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, { pages: [taskSchema.pages[1]], outputViews: [] });
  const release = holdDraft({
    source: DraftSource.Guest,
    formId: FORM_ID,
    answers: { a: "Said as a guest" },
  });
  renderFlow();
  await submitFlow();
  await pause(300);
  noCard();

  release();
  await card();
  expect(screen.getByDisplayValue("Said as a guest")).toBeTruthy();
});

it("offers no withdrawal above a contract, as its flow doesn't", async () => {
  setServedTasks([action, { ...next, isContractSigningAction: true }]);
  setNextForm(FORM_ID, taskSchema);
  renderFlow();
  await submitFlow();
  await card();
  expect(screen.queryByLabelText(withdrawFromAction)).toBeNull();
});

it("waits for the city the next form's first page names", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, {
    pages: [
      {
        id: "n1",
        fields: [
          { id: "city", type: "display", kind: "userLocation", title: "City" },
        ],
      },
    ],
    outputViews: [],
  });
  const release = holdMyLocation();
  renderFlow();
  await submitFlow();
  await pause(300);
  noCard();

  release();
  await card();
  expect(screen.queryByText("Loading location...")).toBeNull();
});

it("draws an answer saved on another device beside a field that fills itself in, saving nothing over it", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, {
    pages: [
      {
        id: "n1",
        fields: [
          taskSchema.pages[1].fields[1],
          {
            id: "share",
            type: "input",
            kind: "custom",
            label: "Share",
            componentId: CustomComponentId.ShareInfoPubliclyToggle,
          },
        ],
      },
    ],
    outputViews: [],
  });
  const release = holdDraft({ ...otherDeviceDraft, pageIndex: 0 });
  renderFlow();
  await submitFlow();
  await pause(300);
  noCard();

  release();
  await card();
  expect(screen.getByDisplayValue("Saved words")).toBeTruthy();
  // Past the wait before an edit saves.
  await pause(1700);
  expect(draftSaves()).toEqual([]);
});

it("draws a guest visit's answers over an untouched draft on this device", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, { pages: [taskSchema.pages[1]], outputViews: [] });
  const answers = { a: "Said as a guest" };
  holdDraft({ source: DraftSource.Guest, formId: FORM_ID, answers })();
  const queryClient = new QueryClient();
  queryClient.setQueryData(
    queryKeys.linkedGuestDraft(FORM_ID),
    makeFormResponse({ answers }),
  );
  renderFlow({ queryClient });
  localStorage.setItem(
    `form:${FORM_ID}:${FORM_ID}`,
    serializeStoredFormDraft({
      formData: {},
      publicAnswers: {},
      currentPageIndex: 0,
      syncedUpdatedAt: null,
    }),
  );
  await submitFlow();
  await card();
  expect(screen.getByDisplayValue("Said as a guest")).toBeTruthy();
});

it("waits for the share link the next form's first page names", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, {
    pages: [
      {
        id: "n1",
        fields: [
          {
            id: "link",
            type: "input",
            kind: "custom",
            label: "Your link",
            componentId: CustomComponentId.ShareUrl,
            componentConfig: { invite: true },
          },
        ],
      },
    ],
    outputViews: [],
  });
  const release = holdShareLink();
  renderFlow();
  await submitFlow();
  await pause(300);
  noCard();

  release();
  await card();
  expect(screen.getByText(SHARE_LINK)).toBeTruthy();
});

it("takes the card back while answers that couldn't load are tried again", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, scoredSchema);
  setHistoryStatus(500);
  renderFlow();
  await submitFlow();
  await card();

  const release = holdSourceAnswers();
  act(() => void window.dispatchEvent(new Event("visibilitychange")));
  await waitFor(noCard);
  release();
  await card();
});

describe("a Kora review whose intro only some members see", () => {
  const kora = { ...next, taskKind: "kora_review" as const };
  beforeEach(() => {
    setServedTasks([action, kora]);
    setNextForm(FORM_ID, cityOnlySchema);
  });

  it("waits for the values that pick its pages", async () => {
    const release = holdVisibilityContext();
    renderFlow();
    await submitFlow();
    await pause(300);
    noCard();

    release();
    await card();
    expect(screen.getByText("For members with a city")).toBeTruthy();
  });

  it("doesn't wait for them once the member has seen it", async () => {
    const release = holdVisibilityContext();
    renderFlow();
    localStorage.setItem(
      koraIntroSeenKey.member({ userId: testAuthUser.id, actionId: kora.id }),
      "true",
    );
    await submitFlow();
    await card();
    release();
  });
});

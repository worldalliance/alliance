import { serializeStoredFormDraft } from "@alliance/shared/forms/formDrafts";
import { taskFlow } from "@alliance/shared/lib/copy";
import { koraIntroSeenKey } from "@alliance/shared/lib/koraIntro";
import { makeAction } from "@alliance/shared/lib/testFixtures";
import { nextTaskName } from "@alliance/shared/lib/useNextTask";
import { act, fireEvent, screen } from "@testing-library/react";
import { testAuthUser } from "../../stories/testData";
import {
  action,
  holdVisibilityContext,
  openFirstQuestionScreen,
  renderFlow,
  serveTaskFlow,
  setNextForm,
  setServedTasks,
  submitFlow,
  taskSchema,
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

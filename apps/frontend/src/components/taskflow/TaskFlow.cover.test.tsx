import { sourceAnswersLoadFailed, taskFlow } from "@alliance/shared/lib/copy";
import { fireEvent, screen, within } from "@testing-library/react";
import { useLocation } from "react-router";
import { testAuthUser } from "../../stories/testData";
import { authValue } from "../../testing/authValue";
import ActionTaskPanelForm from "../ActionTaskPanelForm";
import { KORA_INTRO_LOAD_FAILED } from "../KoraActionIntro";
import {
  card,
  cityOnlySchema,
  FORM_ID,
  header,
  next,
  otherDeviceDraft,
  pause,
  scoredSchema,
} from "./TaskFlow.preview.testing";
import {
  action,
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
  LAZY_PART_TIMEOUT,
  renderFlow,
  submitFlow,
} from "./TaskFlow.testing";

serveTaskFlow();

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

/** Follows the card to the next task. */
const follow = async (offered: HTMLElement) => {
  fireEvent.click(offered);
  await screen.findByText(/^at \/actions\/2 /, {}, { timeout: CLOSE_TIMEOUT });
};

it("opens the next task on the screen its draft was left on, however long the draft takes to load again", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, taskSchema);
  holdDraft(otherDeviceDraft)();
  renderFlow({ page: <TaskPage /> });
  await submitFlow();
  const offered = await card();

  const release = holdDraft(otherDeviceDraft);
  await follow(offered);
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
  await follow(offered);
  expect(screen.getByText("For everyone")).toBeTruthy();
  expect(screen.getByText(/^You scored/).textContent).toBe(shown);
  expect(screen.queryByText("For members who pass")).toBeNull();

  for (const release of releases) release();
  expect(
    await screen.findByRole("dialog", {}, { timeout: CLOSE_TIMEOUT }),
  ).toBeTruthy();
});

it("covers the move with the notice the card showed, without trying those answers again", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, scoredSchema);
  setHistoryStatus(500);
  renderFlow({ page: <TaskPage /> });
  await submitFlow();
  const offered = await card();

  const release = holdSourceAnswers();
  await follow(offered);
  expect(screen.getByText(sourceAnswersLoadFailed)).toBeTruthy();
  release();
});

it("covers the move with the saved answers and header the card showed while the draft loads again", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, taskSchema);
  holdDraft(otherDeviceDraft)();
  renderFlow({ page: <TaskPage /> });
  await submitFlow();
  const offered = await card();

  const release = holdDraft(otherDeviceDraft);
  await follow(offered);
  expect(screen.getByDisplayValue("Saved words")).toBeTruthy();
  expect(screen.getByText(taskFlow.progressSaved)).toBeTruthy();
  release();
});

it("covers the move with a phone question's code request, as the next form has it", async () => {
  setServedTasks([action, next]);
  setNextForm(FORM_ID, {
    pages: [
      {
        id: "n1",
        fields: [
          {
            id: "phone",
            type: "input",
            kind: "phone",
            label: "Phone",
            autoExtractUserData: true,
          },
        ],
      },
    ],
    outputViews: [],
  });
  renderFlow({
    page: <TaskPage />,
    auth: authValue({ user: { ...testAuthUser, phoneNumber: "+14155552671" } }),
  });
  await submitFlow();
  const offered = await card();
  await screen.findByText("Send code", {}, { timeout: LAZY_PART_TIMEOUT });

  const release = holdDraft(otherDeviceDraft);
  await follow(offered);
  expect(screen.getByText("Send code")).toBeTruthy();
  release();
});

it("covers the move to a Kora review with the notice the card showed", async () => {
  setServedTasks([action, { ...next, taskKind: "kora_review" }]);
  setNextForm(FORM_ID, cityOnlySchema);
  refuseVisibilityContext();
  renderFlow({ page: <TaskPage /> });
  await submitFlow();
  const offered = await card();
  expect(screen.getByText(KORA_INTRO_LOAD_FAILED)).toBeTruthy();

  const release = holdVisibilityContext();
  await follow(offered);
  expect(screen.getByText(KORA_INTRO_LOAD_FAILED)).toBeTruthy();
  release();
});

it("covers the move to a Kora review with the intro the card showed", async () => {
  setServedTasks([action, { ...next, taskKind: "kora_review" }]);
  setNextForm(FORM_ID, { ...validatedSchema, variables: [] });
  renderFlow({ page: <TaskPage /> });
  await submitFlow();
  const offered = await card();

  const release = holdValidators();
  await follow(offered);
  expect(screen.getByText("For everyone")).toBeTruthy();
  release();
});

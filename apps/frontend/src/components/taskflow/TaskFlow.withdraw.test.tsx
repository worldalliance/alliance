import { GENERIC_FAILURE } from "@alliance/common/errorMessage";
import { useActionHandlers } from "@alliance/shared/lib/actionPage";
import {
  ActionPageTaskPanelState,
  getActionPageTaskPanelState,
} from "@alliance/shared/lib/actionPageTaskPanel";
import {
  taskFlow,
  taskFlowFallbackTitle,
  taskHeaders,
  withdrawFromAction,
} from "@alliance/shared/lib/copy";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { useLocation } from "react-router";
import ActionTaskPanel from "../ActionTaskPanel";
import { nextAction, nextButton } from "./TaskFlow.next.testing";
import { pause } from "./TaskFlow.preview.testing";
import {
  action as firstAction,
  holdWithdrawal,
  readingOnlySchema,
  serveTaskFlow,
  setServedSchema,
  setServedTasks,
  setServerAction,
  submissionCount,
} from "./TaskFlow.server.testing";
import { CLOSE_TIMEOUT, press, renderFlow, withdraw } from "./TaskFlow.testing";

serveTaskFlow();

const action = { ...firstAction, taskFormId: 9 };

/** The page of whichever of the two tasks the route shows, as the app derives it. */
function TaskPage() {
  const id = useLocation().pathname === "/actions/2" ? 2 : 1;
  const { action: shown, ...handlers } = useActionHandlers(id, true, () => {});
  if (!shown) return null;
  const state = getActionPageTaskPanelState({
    action: shown,
    contractSigned: true,
    isAuthenticated: true,
    hasRefCode: false,
    hasGuestResponse: false,
  });
  return state === ActionPageTaskPanelState.Declined ? (
    <p>{taskHeaders.actionPage.withdrew}</p>
  ) : (
    <ActionTaskPanel
      key={id}
      action={shown}
      userRelation="none"
      forceRenderTask
      onCompleteAction={handlers.onCompleteAction}
      onOptOutAction={handlers.onOptOutAction}
      onDeadlinePassed={handlers.onDeadlinePassed}
    />
  );
}

beforeEach(() => {
  setServedSchema(readingOnlySchema);
  setServerAction(action);
  setServedTasks([action, nextAction]);
});

const reading = () =>
  screen.findByRole(
    "heading",
    { name: taskFlowFallbackTitle.reading },
    { timeout: CLOSE_TIMEOUT },
  );
const open = async () => {
  renderFlow({ page: <TaskPage /> });
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.begin }));
  await reading();
};
const goIntoNext = async () => {
  await open();
  press(taskFlow.submit);
  fireEvent.click(await nextButton(nextAction.name));
  await screen.findByText(/^at \/actions\/2 /, {}, { timeout: CLOSE_TIMEOUT });
  await reading();
};

it("closes a task it went into back to the tasks page", async () => {
  holdWithdrawal(201)();
  await goIntoNext();
  await withdraw();
  expect(
    await screen.findByText("Tasks home", {}, { timeout: CLOSE_TIMEOUT }),
  ).toBeTruthy();
});

it("stays on the page of a task it opened there, which says so", async () => {
  holdWithdrawal(201)();
  await open();
  await withdraw();
  expect(await screen.findByText(taskHeaders.actionPage.withdrew)).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("stays on the page of a task it went into, with the error, when refused", async () => {
  holdWithdrawal(500)();
  await goIntoNext();
  await withdraw();
  expect(await screen.findByText(GENERIC_FAILURE)).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText(/^at \/actions\/2 /)).toBeTruthy();
});

const disabled = (name: string) =>
  screen.getByRole("button", { name }).hasAttribute("disabled");

it("takes no submit, close or second withdrawal until the server answers", async () => {
  const release = holdWithdrawal(500);
  await open();
  await withdraw();
  await waitFor(() => expect(disabled(taskFlow.closeTask)).toBe(true));
  expect(disabled(withdrawFromAction)).toBe(true);
  expect(disabled(taskFlow.submit)).toBe(true);
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  await pause(500);
  expect(submissionCount()).toBe(0);
  expect(screen.getByRole("dialog")).toBeTruthy();

  release();
  expect(await screen.findByText(GENERIC_FAILURE)).toBeTruthy();
  expect(disabled(taskFlow.continue)).toBe(false);
});

it("doesn't begin a task being withdrawn from its card", async () => {
  const release = holdWithdrawal(201);
  renderFlow({ page: <TaskPage /> });
  await screen.findByRole("button", { name: taskFlow.begin });
  await withdraw();
  await waitFor(() => expect(disabled(taskFlow.begin)).toBe(true));
  release();
  expect(await screen.findByText(taskHeaders.actionPage.withdrew)).toBeTruthy();
});

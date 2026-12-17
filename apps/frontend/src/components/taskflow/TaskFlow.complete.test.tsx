import { useActionHandlers } from "@alliance/shared/lib/actionPage";
import { actionStore } from "@alliance/shared/lib/actionStore";
import {
  hasViewerCompletedAction,
  withOptimisticRelation,
} from "@alliance/shared/lib/actionUtils";
import { outputFieldPublicToggle, taskFlow } from "@alliance/shared/lib/copy";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { makeAction } from "@alliance/shared/lib/testFixtures";
import { seedActions } from "@alliance/shared/lib/testing/seedActions";
import { QueryClient } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { testAuthUser } from "../../stories/testData";
import { authValue } from "../../testing/authValue";
import ActionTaskPanelForm from "../ActionTaskPanelForm";
import { flowMotion, SUCCESS_HOLD_MS } from "./flowMotion";
import {
  action,
  CLOSE_TIMEOUT,
  holdSubmit,
  navigate,
  openFirstQuestionScreen,
  outputTaskSchema,
  renderFlow,
  serveTaskFlow,
  setServedSchema,
  setServerAction,
  submitFlow,
  taskSchema,
} from "./TaskFlow.testing";

serveTaskFlow();

afterEach(() => jest.restoreAllMocks());

const narrowViewport = () =>
  jest.spyOn(window, "matchMedia").mockImplementation((media) =>
    Object.assign(new EventTarget(), {
      matches: false,
      media,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
    }),
  );

const completionBackground = () => {
  const background = screen
    .getByText(taskFlow.completeUpdate)
    .closest(".bg-green, .bg-white");
  if (!background) throw new Error("completion text has no background");
  return background;
};

function ActionPagePanel() {
  const { action: pageAction, onCompleteAction } = useActionHandlers(
    1,
    true,
    () => {},
  );
  if (!pageAction) return null;
  if (hasViewerCompletedAction(pageAction)) return <p>Completed panel</p>;
  return (
    <ActionTaskPanelForm
      taskFormId={9}
      onCompleteAction={() => void onCompleteAction()}
      onFormStarted={() => {}}
      onDeadlinePassed={() => {}}
      action={pageAction}
    />
  );
}

it("completes the action only once the member closes the completion card", async () => {
  const onCompleteAction = jest.fn();
  const queryClient = new QueryClient();
  seedActions(queryClient, [makeAction({ id: 1 })]);
  renderFlow({ onCompleteAction, queryClient });
  await submitFlow();

  expect(onCompleteAction).not.toHaveBeenCalled();
  expect(actionStore(queryClient).get(1)?.viewer?.relation).not.toBe(
    "completed",
  );

  fireEvent.click(screen.getByRole("button", { name: taskFlow.viewTasks }));

  await waitFor(() => expect(onCompleteAction).toHaveBeenCalledTimes(1), {
    timeout: CLOSE_TIMEOUT,
  });
  expect(actionStore(queryClient).get(1)?.viewer?.relation).toBe("completed");
});

it("keeps the completion card up when a refetch reports the action completed", async () => {
  const queryClient = new QueryClient();
  renderFlow({ queryClient, page: <ActionPagePanel /> });
  await submitFlow();

  setServerAction(withOptimisticRelation(action, "completed"));
  await act(async () => {
    await queryClient.refetchQueries({ queryKey: queryKeys.action(1) });
    await new Promise((resolve) => setTimeout(resolve, 10));
  });

  expect(screen.getByRole("heading", { name: taskFlow.complete })).toBeTruthy();
  expect(screen.queryByText("Completed panel")).toBeNull();

  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(
    await screen.findByText("Completed panel", {}, { timeout: CLOSE_TIMEOUT }),
  ).toBeTruthy();
});

it("completes the action when Escape closes the completion card", async () => {
  const onCompleteAction = jest.fn();
  renderFlow({ onCompleteAction });
  await submitFlow();

  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

  await waitFor(() => expect(onCompleteAction).toHaveBeenCalledTimes(1), {
    timeout: CLOSE_TIMEOUT,
  });
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("completes the action when the member leaves the completion card through the nav", async () => {
  const onCompleteAction = jest.fn();
  renderFlow({ onCompleteAction });
  await submitFlow();

  act(() => navigate("/forum"));
  await screen.findByText("Forum");

  expect(onCompleteAction).toHaveBeenCalledTimes(1);
});

it("completes the action when the member leaves through the nav mid-submit", async () => {
  const release = holdSubmit();
  const onCompleteAction = jest.fn();
  renderFlow({ onCompleteAction });
  await openFirstQuestionScreen();
  fireEvent.change(screen.getByRole("textbox", { name: /First impression/ }), {
    target: { value: "Helpful" },
  });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.submit }));
  const close = screen.getByRole("button", { name: taskFlow.closeTask });
  await waitFor(() => expect(close).toHaveProperty("disabled", true));

  act(() => navigate("/forum"));
  await screen.findByText("Forum");
  release();
  await waitFor(() => expect(onCompleteAction).toHaveBeenCalledTimes(1));

  act(() => navigate("/actions/1"));
  expect(
    await screen.findByRole("button", { name: taskFlow.begin }),
  ).toBeTruthy();
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("goes to the tasks homepage from the completion card's View tasks", async () => {
  const onCompleteAction = jest.fn();
  renderFlow({ onCompleteAction });
  await submitFlow();

  fireEvent.click(screen.getByRole("button", { name: taskFlow.viewTasks }));

  expect(
    await screen.findByText("Tasks home", {}, { timeout: CLOSE_TIMEOUT }),
  ).toBeTruthy();
  expect(onCompleteAction).toHaveBeenCalledTimes(1);
});

it("only closes on the tasks homepage from the completion card's View tasks", async () => {
  const onCompleteAction = jest.fn();
  renderFlow({ onCompleteAction, path: "/tasks" });
  await submitFlow();

  fireEvent.click(screen.getByRole("button", { name: taskFlow.viewTasks }));

  await waitFor(() => expect(onCompleteAction).toHaveBeenCalledTimes(1), {
    timeout: CLOSE_TIMEOUT,
  });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.getByText("at /tasks default")).toBeTruthy();
});

it("goes to the tasks homepage from the completion card's View tasks", async () => {
  const onCompleteAction = jest.fn();
  renderFlow({ onCompleteAction });
  await submitFlow();

  fireEvent.click(screen.getByRole("button", { name: taskFlow.viewTasks }));

  await waitFor(() => expect(onCompleteAction).toHaveBeenCalledTimes(1), {
    timeout: CLOSE_TIMEOUT,
  });
  expect(await screen.findByText("Tasks home")).toBeTruthy();
});

it("goes straight to the invites page from the completion card, completing the task", async () => {
  const onCompleteAction = jest.fn();
  renderFlow({ onCompleteAction });
  await submitFlow();

  fireEvent.click(screen.getByRole("button", { name: taskFlow.inviteFriend }));

  expect(screen.getByText("Invites")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(onCompleteAction).toHaveBeenCalledTimes(1);
  expect(await screen.findByText("nav expanded")).toBeTruthy();
  // The background's close handler didn't also carry the member to /tasks.
  expect(screen.getByText(/^at \/invites /)).toBeTruthy();
});

it("hides the member's answers card on completion without an output view", async () => {
  renderFlow();
  await submitFlow();
  expect(screen.queryByText(testAuthUser.name)).toBeNull();
});

it("shows the member's answers on completion as Activity draws them", async () => {
  setServedSchema(outputTaskSchema);
  renderFlow({
    auth: authValue({
      user: { ...testAuthUser, customCityString: "Near the bay" },
    }),
  });
  await submitFlow();
  expect(screen.getByText(testAuthUser.name)).toBeTruthy();
  expect(screen.getByText("First impression")).toBeTruthy();
  expect(screen.getByDisplayValue("Helpful")).toBeTruthy();
  expect(screen.queryByText("Near the bay")).toBeNull();
});

it("shows no answers card on completion when the member kept their answer private", async () => {
  setServedSchema(outputTaskSchema);
  renderFlow();
  await openFirstQuestionScreen();
  fireEvent.change(screen.getByRole("textbox", { name: /First impression/ }), {
    target: { value: "Helpful" },
  });
  fireEvent.click(
    screen.getByRole("checkbox", {
      name: outputFieldPublicToggle.hidePublicly,
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: taskFlow.next }));
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.submit }));
  await screen.findByRole("heading", { name: taskFlow.complete });

  expect(screen.queryByText(testAuthUser.name)).toBeNull();
  expect(screen.queryByDisplayValue("Helpful")).toBeNull();
});

it("shows the form's completion subtitle in place of the default", async () => {
  setServedSchema({
    ...taskSchema,
    completionSubtitle: "Welcome to the Alliance!",
  });
  renderFlow();
  await submitFlow();
  expect(screen.getByText("Welcome to the Alliance!")).toBeTruthy();
  expect(screen.queryByText(taskFlow.completeUpdate)).toBeNull();
});

it("closes the completion screen on a tap on its background, not its content", async () => {
  const onCompleteAction = jest.fn();
  setServedSchema(outputTaskSchema);
  renderFlow({ onCompleteAction, path: "/tasks" });
  await submitFlow();

  fireEvent.click(screen.getByRole("heading", { name: taskFlow.complete }));
  fireEvent.click(screen.getByText(taskFlow.completeUpdate));
  fireEvent.click(screen.getByText(testAuthUser.name));
  await act(() => new Promise((resolve) => setTimeout(resolve, CLOSE_TIMEOUT)));
  expect(onCompleteAction).not.toHaveBeenCalled();

  fireEvent.click(completionBackground());
  await waitFor(() => expect(onCompleteAction).toHaveBeenCalledTimes(1), {
    timeout: CLOSE_TIMEOUT,
  });
});

it("keeps the completion screen open when a selection drag ends on it", async () => {
  const onCompleteAction = jest.fn();
  renderFlow({ onCompleteAction, path: "/tasks" });
  await submitFlow();

  fireEvent.pointerDown(
    screen.getByRole("heading", { name: taskFlow.complete }),
  );
  fireEvent.click(completionBackground());

  await act(() => new Promise((resolve) => setTimeout(resolve, CLOSE_TIMEOUT)));
  expect(onCompleteAction).not.toHaveBeenCalled();
});

it("turns the nav back from green before the completion card shrinks away", async () => {
  narrowViewport();
  renderFlow();
  await submitFlow();
  expect(await screen.findByText("nav green")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: taskFlow.viewTasks }));

  expect(await screen.findByText("nav plain")).toBeTruthy();
  expect(screen.getByText("nav collapsed")).toBeTruthy();
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(
    await screen.findByText("nav expanded", {}, { timeout: CLOSE_TIMEOUT }),
  ).toBeTruthy();
  expect(screen.getByRole("dialog")).toBeTruthy();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("holds the completion screen and the nav green on a narrow screen, then turns them white with a green title, staying open", async () => {
  narrowViewport();
  renderFlow();
  await submitFlow();
  const title = screen.getByRole("heading", { name: taskFlow.complete });
  expect(await screen.findByText("nav green")).toBeTruthy();
  expect(title.classList.contains("text-white")).toBe(true);

  await act(
    () =>
      new Promise((resolve) =>
        setTimeout(
          resolve,
          flowMotion.success.durationMs + SUCCESS_HOLD_MS * 0.75,
        ),
      ),
  );
  expect(screen.getByText("nav green")).toBeTruthy();

  expect(
    await screen.findByText("nav plain", {}, { timeout: SUCCESS_HOLD_MS }),
  ).toBeTruthy();
  expect(title.classList.contains("text-green")).toBe(true);
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(screen.getByText("nav collapsed")).toBeTruthy();
});

it("shows the completion screen in its white colours on a wide screen, without the green", async () => {
  renderFlow();
  await submitFlow();
  const title = screen.getByRole("heading", { name: taskFlow.complete });

  expect(title.classList.contains("text-green")).toBe(true);
  expect(completionBackground().classList.contains("bg-white")).toBe(true);
  await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
  expect(screen.getByText("nav plain")).toBeTruthy();
  expect(title.classList.contains("text-green")).toBe(true);
});

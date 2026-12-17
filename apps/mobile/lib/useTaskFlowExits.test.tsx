import {
  TaskFlowReturnProvider,
  useTaskFlowReturn,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { act, renderHook } from "@testing-library/react";
import * as expoRouter from "expo-router";
import { useTaskFlowExits } from "./useTaskFlowExits";

afterEach(() => jest.restoreAllMocks());

const setup = ({
  complete = false,
  continued = false,
  closing = false,
  pathname = "/actions/4",
  closed = Promise.resolve(),
}: {
  complete?: boolean;
  continued?: boolean;
  closing?: boolean;
  pathname?: string;
  closed?: Promise<void>;
} = {}) => {
  jest.spyOn(expoRouter, "usePathname").mockReturnValue(pathname);
  const steps: string[] = [];
  jest
    .spyOn(expoRouter.router, "dismissTo")
    .mockImplementation((to) => void steps.push(`back to ${String(to)}`));
  jest
    .spyOn(expoRouter.router, "push")
    .mockImplementation((to) => void steps.push(`on to ${String(to)}`));
  const { result } = renderHook(
    () => ({
      exits: useTaskFlowExits({
        complete,
        onComplete: () => void steps.push("completed"),
        close: async (then) => {
          await closed;
          steps.push("closed");
          then();
        },
        closeNow: () => void steps.push("closed"),
        isClosing: () => closing,
      }),
      flow: useTaskFlowReturn(),
    }),
    { wrapper: TaskFlowReturnProvider },
  );
  if (continued) result.current.exits.onContinued();
  return { result, steps };
};

it("closes onto the page the member was on, completing only from the completion screen", async () => {
  const working = setup();
  await act(() => working.result.current.exits.dismiss());
  expect(working.steps).toEqual(["closed"]);

  const done = setup({ complete: true });
  await act(() => done.result.current.exits.dismiss());
  expect(done.steps).toEqual(["closed", "completed"]);
});

it("closes a task the member swiped into back to their tasks, the once", async () => {
  const working = setup({ continued: true });
  await act(() => working.result.current.exits.dismiss());
  expect(working.steps).toEqual(["closed", "back to /"]);
  await act(() => working.result.current.exits.dismiss());
  expect(working.steps.slice(2)).toEqual(["closed"]);

  const done = setup({ continued: true, complete: true });
  await act(() => done.result.current.exits.dismiss());
  expect(done.steps).toEqual(["closed", "completed", "back to /"]);
});

it("closes onto the task's own page once another page took over from the flow", async () => {
  const { result, steps } = setup({ continued: true });
  expect(result.current.exits.takeContinued()).toBe(true);
  await act(() => result.current.exits.dismiss());
  expect(steps).toEqual(["closed"]);
});

it("withdraws back to the tasks only from a task the member swiped into", () => {
  const opened = setup();
  opened.result.current.exits.onWithdrawal(true);
  expect(opened.steps).toEqual(["closed"]);

  const swiped = setup({ continued: true });
  swiped.result.current.exits.onWithdrawal(true);
  expect(swiped.steps).toEqual(["closed", "back to /"]);

  const refused = setup({ continued: true });
  refused.result.current.exits.onWithdrawal(false);
  expect(refused.steps).toEqual(["closed"]);
});

it("moves on behind a cover, into the next task or to the tasks page", () => {
  const next = setup({ complete: true });
  act(() => next.result.current.exits.openTask(7));
  expect(next.steps).toEqual(["closed", "completed", "on to /actions/7"]);
  expect(next.result.current.flow.continuingActionId).toBe(7);

  const home = setup({ complete: true });
  act(() => home.result.current.exits.goHome());
  expect(home.steps).toEqual(["closed", "completed", "back to /"]);
  expect(home.result.current.flow.continuingHome).toBe(true);
});

it("stays on the tasks page when the flow was opened there", () => {
  const { result, steps } = setup({ complete: true, pathname: "/" });
  act(() => result.current.exits.goHome());
  expect(steps).toEqual(["closed", "completed"]);
});

it("completes, then opens the task's details, once the flow has closed", async () => {
  const closed = Promise.withResolvers<void>();
  const { result, steps } = setup({
    complete: true,
    pathname: "/",
    closed: closed.promise,
  });
  const finished = result.current.exits.finish(() =>
    expoRouter.router.push("/actions/4"),
  );
  expect(steps).toEqual([]);

  closed.resolve();
  await act(() => finished);
  expect(steps).toEqual(["closed", "completed", "on to /actions/4"]);
});

it("ignores the card while the flow is already closing", () => {
  const { result, steps } = setup({ complete: true, closing: true });
  act(() => {
    result.current.exits.openTask(7);
    result.current.exits.goHome();
  });
  expect(steps).toEqual([]);
});

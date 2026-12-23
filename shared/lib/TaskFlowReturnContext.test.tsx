import { act, renderHook } from "@testing-library/react";
import {
  CONTINUE_TIMEOUT_MS,
  TaskFlowReturnProvider,
  useContinueCover,
  useHeldContinuation,
  useReopenLeftTask,
  useTaskFlowReturn,
  useTopOnReturnHome,
} from "./TaskFlowReturnContext";

it("remembers the task left mid-flow until it's cleared", () => {
  const hook = renderHook(() => useTaskFlowReturn(), {
    wrapper: TaskFlowReturnProvider,
  });
  expect(hook.result.current.leftTask).toBeNull();

  act(() => hook.result.current.leaveTask({ actionId: 7, continued: false }));
  expect(hook.result.current.leftTask?.actionId).toBe(7);

  act(() => hook.result.current.clearLeftTask());
  expect(hook.result.current.leftTask).toBeNull();
});

it("throws outside the provider", () => {
  const error = jest.spyOn(console, "error").mockImplementation(() => {});
  expect(() => renderHook(() => useTaskFlowReturn())).toThrow(
    "TaskFlowReturnProvider",
  );
  error.mockRestore();
});

it("reopens a left task once, on its own page, when the flow is ready", () => {
  const begin = jest.fn();
  const hook = renderHook(
    ({ actionId, onTaskPage, ready }) => {
      useReopenLeftTask({ actionId, onTaskPage, ready, begin });
      return useTaskFlowReturn();
    },
    {
      wrapper: TaskFlowReturnProvider,
      initialProps: { actionId: 7, onTaskPage: false, ready: false },
    },
  );
  act(() => hook.result.current.leaveTask({ actionId: 7, continued: false }));

  hook.rerender({ actionId: 8, onTaskPage: true, ready: true });
  hook.rerender({ actionId: 7, onTaskPage: false, ready: true });
  hook.rerender({ actionId: 7, onTaskPage: true, ready: false });
  expect(begin).not.toHaveBeenCalled();

  hook.rerender({ actionId: 7, onTaskPage: true, ready: true });
  hook.rerender({ actionId: 7, onTaskPage: true, ready: true });
  expect(begin).toHaveBeenCalledTimes(1);
  expect(hook.result.current.leftTask).toBeNull();
});

it("holds a task both left mid-flow and continued into until it would open on the drawn page", () => {
  const begin = jest.fn();
  const hook = renderHook(
    ({ continueReady }) => {
      useReopenLeftTask({
        actionId: 7,
        onTaskPage: true,
        ready: true,
        continueReady,
        begin,
      });
      return useTaskFlowReturn();
    },
    {
      wrapper: TaskFlowReturnProvider,
      initialProps: { continueReady: false },
    },
  );
  act(() => {
    hook.result.current.leaveTask({ actionId: 7, continued: false });
    hook.result.current.continueInto(7);
  });
  expect(begin).not.toHaveBeenCalled();

  hook.rerender({ continueReady: true });
  expect(begin).toHaveBeenCalledTimes(1);
  expect(hook.result.current.leftTask).toBeNull();
  expect(hook.result.current.continuingActionId).toBeNull();
});

it("opens the task a next-task button continued into, in place, clearing the continuation with it", () => {
  const begin = jest.fn();
  const hook = renderHook(
    ({ onTaskPage, ready }) => ({
      opensInPlace: useReopenLeftTask({
        actionId: 7,
        onTaskPage,
        ready,
        begin,
      }),
      flowReturn: useTaskFlowReturn(),
    }),
    {
      wrapper: TaskFlowReturnProvider,
      initialProps: { onTaskPage: false, ready: true },
    },
  );
  act(() => hook.result.current.flowReturn.continueInto(7));
  hook.rerender({ onTaskPage: true, ready: false });
  expect(begin).not.toHaveBeenCalled();

  hook.rerender({ onTaskPage: true, ready: true });
  expect(begin).toHaveBeenCalledTimes(1);
  expect(hook.result.current.opensInPlace.current).toBe(true);
  expect(hook.result.current.flowReturn.continuingActionId).toBeNull();
});

it("says a left task was continued into as it reopens, without opening it in place", () => {
  const onContinued = jest.fn();
  const hook = renderHook(
    () => ({
      opensInPlace: useReopenLeftTask({
        actionId: 7,
        onTaskPage: true,
        ready: true,
        begin: () => {},
        onContinued,
      }),
      flowReturn: useTaskFlowReturn(),
    }),
    { wrapper: TaskFlowReturnProvider },
  );
  act(() =>
    hook.result.current.flowReturn.leaveTask({ actionId: 7, continued: false }),
  );
  expect(onContinued).not.toHaveBeenCalled();
  act(() =>
    hook.result.current.flowReturn.leaveTask({ actionId: 7, continued: true }),
  );
  expect(onContinued).toHaveBeenCalledTimes(1);
  expect(hook.result.current.opensInPlace.current).toBe(false);
});

it("gives up on a continuation whose task never opens", () => {
  jest.useFakeTimers();
  const hook = renderHook(() => useTaskFlowReturn(), {
    wrapper: TaskFlowReturnProvider,
  });
  act(() => hook.result.current.continueInto(7));
  act(() => jest.advanceTimersByTime(CONTINUE_TIMEOUT_MS - 1));
  expect(hook.result.current.continuingActionId).toBe(7);
  act(() => jest.advanceTimersByTime(1));
  expect(hook.result.current.continuingActionId).toBeNull();
  jest.useRealTimers();
});

it("ends a continuation once the member leaves for another page, and shows a spinner only for a slow wait", () => {
  jest.useFakeTimers();
  const hook = renderHook(
    ({ pathname, onTaskPage }) => ({
      slow: useContinueCover({ pathname, onTaskPage }),
      flowReturn: useTaskFlowReturn(),
    }),
    {
      wrapper: TaskFlowReturnProvider,
      initialProps: { pathname: "/actions/1", onTaskPage: false },
    },
  );
  act(() => hook.result.current.flowReturn.continueInto(7));
  expect(hook.result.current.slow).toBe(false);

  hook.rerender({ pathname: "/actions/7", onTaskPage: true });
  act(() => jest.advanceTimersByTime(500));
  expect(hook.result.current.slow).toBe(true);
  expect(hook.result.current.flowReturn.continuingActionId).toBe(7);

  hook.rerender({ pathname: "/forum", onTaskPage: false });
  expect(hook.result.current.flowReturn.continuingActionId).toBeNull();
  jest.useRealTimers();
});

it("holds the cover's action briefly after the continuation ends", () => {
  jest.useFakeTimers();
  const hook = renderHook(
    () => ({ held: useHeldContinuation(200), flowReturn: useTaskFlowReturn() }),
    { wrapper: TaskFlowReturnProvider },
  );
  expect(hook.result.current.held.actionId).toBeNull();

  act(() => hook.result.current.flowReturn.continueInto(7));
  expect(hook.result.current.held).toEqual({ actionId: 7, leaving: false });

  act(() => hook.result.current.flowReturn.clearContinuing());
  expect(hook.result.current.held).toEqual({ actionId: 7, leaving: true });

  act(() => jest.advanceTimersByTime(200));
  expect(hook.result.current.held.actionId).toBeNull();
  jest.useRealTimers();
});

it("scrolls the tasks page to its top as the last card carries the member there", () => {
  const scrollToTop = jest.fn();
  const hook = renderHook(
    () => {
      useTopOnReturnHome(scrollToTop);
      return useTaskFlowReturn();
    },
    { wrapper: TaskFlowReturnProvider },
  );
  expect(scrollToTop).not.toHaveBeenCalled();

  act(() => hook.result.current.continueHome());
  expect(scrollToTop).toHaveBeenCalledTimes(1);

  act(() => hook.result.current.clearHome());
  expect(scrollToTop).toHaveBeenCalledTimes(1);
});

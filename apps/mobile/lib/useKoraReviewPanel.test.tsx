import { koraActionReviewPath } from "@alliance/common/kora";
import {
  TaskFlowReturnProvider,
  useTaskFlowReturn,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { act, renderHook } from "@testing-library/react";
import * as expoRouter from "expo-router";
import { type ReactNode } from "react";
import { useKoraReviewPanel } from "./useKoraReviewPanel";

const ACTION_ID = 4;

const setup = () => {
  jest
    .spyOn(expoRouter, "usePathname")
    .mockReturnValue(`/actions/${ACTION_ID}`);
  jest
    .spyOn(expoRouter, "useLocalSearchParams")
    .mockReturnValue({ id: String(ACTION_ID) });
  const dismissTo = jest.spyOn(expoRouter.router, "dismissTo");
  const push = jest.spyOn(expoRouter.router, "push");
  const { wrapper: Queries } = queryWrapper();
  const { result } = renderHook(
    () => ({
      panel: useKoraReviewPanel({ actionId: ACTION_ID, ready: true }),
      flow: useTaskFlowReturn(),
    }),
    {
      wrapper: ({ children }: { children: ReactNode }) => (
        <Queries>
          <TaskFlowReturnProvider>{children}</TaskFlowReturnProvider>
        </Queries>
      ),
    },
  );
  return { dismissTo, push, result };
};

afterEach(() => jest.restoreAllMocks());

it("closes a review opened from its own page onto that page", () => {
  const { dismissTo, result } = setup();
  act(() => result.current.panel.setOpen(koraActionReviewPath(ACTION_ID)));
  act(() => result.current.panel.close());
  expect(result.current.panel.open).toBeNull();
  expect(dismissTo).not.toHaveBeenCalled();
});

it("closes a review the member swiped into back to their tasks", () => {
  const { dismissTo, result } = setup();
  act(() => result.current.flow.continueInto(ACTION_ID));
  expect(result.current.panel.open).toBe(koraActionReviewPath(ACTION_ID));
  expect(result.current.panel.inPlace).toBe(true);

  act(() => result.current.panel.close());
  expect(result.current.panel.open).toBeNull();
  expect(dismissTo).toHaveBeenCalledWith("/");
});

it("opens the next task behind a cover, leaving a review swiped into without a stop at the tasks", () => {
  const { dismissTo, push, result } = setup();
  act(() => result.current.flow.continueInto(ACTION_ID));
  act(() => result.current.panel.openTask(7));
  expect(result.current.panel.open).toBeNull();
  expect(result.current.flow.continuingActionId).toBe(7);
  expect(push).toHaveBeenCalledWith("/actions/7");
  expect(dismissTo).not.toHaveBeenCalled();
});

it("goes to the tasks page behind a cover", () => {
  const { dismissTo, result } = setup();
  act(() => result.current.panel.setOpen(koraActionReviewPath(ACTION_ID)));
  act(() => result.current.panel.goHome());
  expect(result.current.panel.open).toBeNull();
  expect(result.current.flow.continuingHome).toBe(true);
  expect(dismissTo).toHaveBeenCalledWith("/");
});

import { koraActionReviewPath } from "@alliance/common/kora";
import { actionStore } from "@alliance/shared/lib/actionStore";
import {
  TaskFlowReturnProvider,
  useTaskFlowReturn,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { makeAction } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { seedActions } from "@alliance/shared/lib/testing/seedActions";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { act, renderHook, waitFor } from "@testing-library/react";
import * as expoRouter from "expo-router";
import { type ReactNode } from "react";
import { useKoraReviewPanel } from "./useKoraReviewPanel";

const ACTION_ID = 4;
const review = makeAction({ id: ACTION_ID, taskKind: "kora_review" });
const next = makeAction({ id: 7, taskFormId: 12 });

const asked: string[] = [];
let listLoads = 0;
serveApi(
  routes({
    "GET /actions/loggedIn": () => {
      listLoads += 1;
      return Response.json([review, next]);
    },
    "GET /actions/slug/:id": ({ params }) => {
      asked.push(`action ${params.id}`);
      return Response.json(next);
    },
    "GET /tasks/slug/:id": ({ params }) => {
      asked.push(`form ${params.id}`);
      return Response.json({
        id: 12,
        title: "Next",
        formSnapshotId: 1,
        schema: { pages: [], outputViews: [] },
      });
    },
  }),
);
beforeEach(() => {
  asked.length = 0;
});

const setup = ({ onTaskPage = true } = {}) => {
  jest
    .spyOn(expoRouter, "usePathname")
    .mockReturnValue(onTaskPage ? `/actions/${ACTION_ID}` : "/");
  jest
    .spyOn(expoRouter, "useLocalSearchParams")
    .mockReturnValue(onTaskPage ? { id: String(ACTION_ID) } : {});
  const dismissTo = jest.spyOn(expoRouter.router, "dismissTo");
  const push = jest.spyOn(expoRouter.router, "push");
  const { client, wrapper: Queries } = queryWrapper();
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
  return { client, dismissTo, push, result };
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

it("offers the next task only once the review is over, then opens it behind a cover without a stop at the tasks", async () => {
  const { dismissTo, push, result } = setup();
  const offered = () => {
    const { next } = result.current.panel;
    return typeof next === "object" ? next : null;
  };
  act(() => result.current.flow.continueInto(ACTION_ID));
  await waitFor(() => expect(asked).toContain("form 12"));
  expect(offered()).toBeNull();

  act(() => result.current.panel.onOver(true));
  await waitFor(() => expect(offered()?.action.id).toBe(7));
  act(() => offered()?.onOpen());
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

it("closes the review for the invites", () => {
  const { dismissTo, push, result } = setup();
  act(() => result.current.flow.continueInto(ACTION_ID));
  act(() => result.current.panel.openInvites());
  expect(result.current.panel.open).toBeNull();
  expect(push).toHaveBeenCalledWith("/invites");
  expect(dismissTo).not.toHaveBeenCalled();
});

it("closes the review for the task's page, staying there when already on it", () => {
  const there = setup();
  act(() => there.result.current.flow.continueInto(ACTION_ID));
  act(() => there.result.current.panel.openTaskPage());
  expect(there.result.current.panel.open).toBeNull();
  expect(there.push).not.toHaveBeenCalled();
  expect(there.dismissTo).not.toHaveBeenCalled();

  const elsewhere = setup({ onTaskPage: false });
  act(() =>
    elsewhere.result.current.panel.setOpen(koraActionReviewPath(ACTION_ID)),
  );
  act(() => elsewhere.result.current.panel.openTaskPage());
  expect(elsewhere.result.current.panel.open).toBeNull();
  expect(elsewhere.push).toHaveBeenCalledWith(`/actions/${ACTION_ID}`);
});

it("loads the next task while the review is open", async () => {
  const { result } = setup();
  expect(asked).toEqual([]);
  act(() => result.current.panel.setOpen(koraActionReviewPath(ACTION_ID)));
  await waitFor(() => expect(asked).toContain("form 12"));
  expect(asked).toContain("action 7");
});

it("marks the review completed in the app's list as it goes to the tasks page", () => {
  const { client, result } = setup();
  seedActions(client, [review]);
  act(() => result.current.panel.setOpen(koraActionReviewPath(ACTION_ID)));
  act(() => result.current.panel.goHome());
  expect(actionStore(client).get(ACTION_ID)?.userRelation).toBe("completed");
});

it("reloads the list once as it goes to the tasks page", async () => {
  const { result } = setup();
  act(() => result.current.panel.setOpen(koraActionReviewPath(ACTION_ID)));
  await waitFor(() => expect(asked).toContain("form 12"));
  const before = listLoads;
  act(() => result.current.panel.goHome());
  await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
  expect(listLoads - before).toBe(1);
});

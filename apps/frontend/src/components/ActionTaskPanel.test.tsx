import { MEMBER_ACTION_DEADLINE_PASSED } from "@alliance/common/actionActivity";
import { AnalyticsEvent } from "@alliance/common/analytics";
import * as analyticsModule from "@alliance/shared/lib/analytics";
import { taskFlow } from "@alliance/shared/lib/copy";
import { TaskFlowCompletionProvider } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { TaskFlowReturnProvider } from "@alliance/shared/lib/TaskFlowReturnContext";
import { makeAction, makeViewer } from "@alliance/shared/lib/testFixtures";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { END_CARD_NAME } from "@alliance/shared/lib/useNextTask";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import { ToastProvider } from "@alliance/sharedweb/ui/ToastProvider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AuthContext } from "../lib/AuthContext";
import { testAuthUser } from "../stories/testData";
import { authValue } from "../testing/authValue";
import ActionTaskPanel, { type ActionTaskPanelProps } from "./ActionTaskPanel";
import { stubTasksHomePreview } from "./taskflow/TasksHomePreview.testing";

// Only the form and location fetches are routed, so a submit or guest-draft request fails the test.
const api = serveApi(
  routes({
    "GET /tasks/slug/:id": () =>
      Response.json({
        id: 7,
        title: "task",
        formSnapshotId: 1,
        schema: {
          pages: [
            {
              id: "p1",
              fields: [
                { id: "f1", type: "input", kind: "text", label: "Your name" },
              ],
            },
          ],
          outputViews: [],
        },
      }),
    "GET /user/mylocation": () => Response.json({ city: null }),
  }),
);

beforeEach(() => localStorage.clear());
stubTasksHomePreview();

const typeName = async () => {
  fireEvent.click(await screen.findByRole("button", { name: taskFlow.begin }));
  fireEvent.change(await screen.findByRole("textbox"), {
    target: { value: "Ada" },
  });
};

const renderPanel = (
  props: Pick<ActionTaskPanelProps, "action"> &
    Partial<
      Pick<
        ActionTaskPanelProps,
        "onCompleteAction" | "onDeadlinePassed" | "disabled"
      >
    >,
) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <SiteAppProvider>
          <AuthContext.Provider value={authValue({ user: testAuthUser })}>
            <ToastProvider>
              <TaskFlowReturnProvider>
                <TaskFlowCompletionProvider>
                  <ActionTaskPanel
                    userRelation="none"
                    onCompleteAction={() => {}}
                    onOptOutAction={() => {}}
                    onDeadlinePassed={() => {}}
                    {...props}
                  />
                </TaskFlowCompletionProvider>
              </TaskFlowReturnProvider>
            </ToastProvider>
          </AuthContext.Provider>
        </SiteAppProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe("ActionTaskPanel in staff preview", () => {
  it("runs staff through the form to the completion card without submitting, keeping it, tracking a form start, or saying their tasks are done", async () => {
    const onCompleteAction = jest.fn();
    const captureEvent = jest.spyOn(analyticsModule, "captureEvent");
    renderPanel({
      action: makeAction({
        taskFormId: 7,
        taskKind: "form",
        status: "draft",
        viewer: makeViewer({
          memberActionStarted: false,
          staffPreview: true,
        }),
      }),
      onCompleteAction,
    });

    await typeName();
    fireEvent.click(screen.getByRole("button", { name: taskFlow.submit }));

    expect(
      await screen.findByRole("heading", { name: taskFlow.complete }),
    ).toBeTruthy();
    expect(onCompleteAction).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: END_CARD_NAME })).toBeNull();
    expect(screen.queryByText("View tasks")).toBeNull();
    expect(
      screen.getAllByRole("button", { name: taskFlow.inviteFriend }),
    ).toHaveLength(1);
    expect(
      screen.getAllByRole("button", { name: taskFlow.closeTask }),
    ).toHaveLength(1);
    expect(localStorage.length).toBe(0);
    expect(captureEvent).not.toHaveBeenCalledWith(
      AnalyticsEvent.FormStarted,
      expect.anything(),
    );
  });
});

describe("ActionTaskPanel past the deadline", () => {
  it("hands the server's deadline refusal to onDeadlinePassed", async () => {
    api.alsoServing({
      "GET /tasks/draft/:id": () => Response.json({}),
      "GET /tasks/formDraft/:id": () => Response.json({}),
      "GET /actions/loggedIn": () => Response.json([]),
      "POST /tasks/submitForm/:id": () =>
        Response.json(
          { statusCode: 403, message: MEMBER_ACTION_DEADLINE_PASSED },
          { status: 403 },
        ),
    });
    const onDeadlinePassed = jest.fn();
    renderPanel({ action: makeAction({ taskFormId: 7 }), onDeadlinePassed });

    await typeName();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: taskFlow.submit }));
    });

    expect(await screen.findByText(MEMBER_ACTION_DEADLINE_PASSED)).toBeTruthy();
    expect(onDeadlinePassed).toHaveBeenCalledTimes(1);
  });
});

describe("ActionTaskPanel while disabled", () => {
  it("renders no task form for an action without one", async () => {
    renderPanel({ action: makeAction({ taskFormId: null }), disabled: true });
    await act(async () => {});

    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("status", { name: "Loading..." })).toBeNull();
  });
});

import { MEMBER_ACTION_DEADLINE_PASSED } from "@alliance/common/actionActivity";
import { AnalyticsEvent } from "@alliance/common/analytics";
import * as actionsListPageModule from "@alliance/shared/lib/actionsListPage";
import { dismissActionErrorMessage } from "@alliance/shared/lib/actionsListPage";
import type { ActionWithAwayStatus } from "@alliance/shared/lib/actionUtils";
import * as analyticsModule from "@alliance/shared/lib/analytics";
import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import {
  makeAction,
  makeEvent,
  makeViewer,
} from "@alliance/shared/lib/testFixtures";
import * as aggregateViewsModule from "@alliance/shared/lib/useTaskFormAggregateViews";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import { ToastProvider } from "@alliance/sharedweb/ui/ToastProvider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { addDays } from "date-fns";
import { useEffect } from "react";
import { MemoryRouter } from "react-router";
import * as followUpFormPanelModule from "../../components/FollowUpFormPanel";
import * as homeFeedModule from "../../components/HomeFeed";
import * as homeUpdatesCarouselModule from "../../components/HomeUpdatesCarousel";
import * as homeUpdatesSidebarModule from "../../components/HomeUpdatesSidebar";
import { type LoadFailure } from "../../components/LoadFailed";
import TasksHomePreview from "../../components/taskflow/TasksHomePreview";
import { AuthContext } from "../../lib/AuthContext";
import * as taskActionsDataModule from "../../lib/useTaskActionsData";
import * as utilsModule from "../../lib/utils";
import { testAuthUser } from "../../stories/testData";
import { authValue } from "../../testing/authValue";
import HomePage from "./HomePage";
import * as largeActionCardModule from "./LargeActionCard";
import * as taskNavigatorRowModule from "./TaskNavigatorRow";

declare const happyDOM: {
  setViewport: (viewport: { width: number }) => void;
};

let actions: ActionWithAwayStatus[] | null = [];
let generalUpdatesFailure: LoadFailure | null = null;
let actionsFailure: LoadFailure | null = null;
let handleDismissAction: (actionId: number) => Promise<void> = async () => {};

beforeEach(() => {
  jest
    .spyOn(taskActionsDataModule, "useTaskActionsData")
    .mockImplementation(() => ({
      actions,
      generalUpdates: [],
      generalUpdatesFailure,
      actionsFailure,
      handleDismissAction,
      handleDismissGeneralUpdate: async () => {},
    }));
  jest.spyOn(utilsModule, "useSidFromParams").mockImplementation(() => {});
  jest.spyOn(homeFeedModule, "default").mockImplementation(() => <div />);
  jest
    .spyOn(homeUpdatesCarouselModule, "default")
    .mockImplementation(() => <p>Updates carousel</p>);
  jest
    .spyOn(homeUpdatesSidebarModule, "default")
    .mockImplementation(() => <p>Updates sidebar</p>);
  jest
    .spyOn(largeActionCardModule, "default")
    .mockImplementation(() => <div />);
  jest
    .spyOn(aggregateViewsModule, "useTaskFormsAggregateViews")
    .mockReturnValue({});
});

afterEach(() => {
  actions = [];
  generalUpdatesFailure = null;
  actionsFailure = null;
  handleDismissAction = async () => {};
});

const deadlineInDays = (days: number) => [
  makeEvent({
    newStatus: "office_action",
    date: addDays(new Date(), days).toISOString(),
  }),
];

const renderHomePage = (page = <HomePage />, queryClient = new QueryClient()) =>
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <AuthContext.Provider
          value={authValue({
            user: { ...testAuthUser, hasActiveContract: true },
          })}
        >
          <SiteAppProvider>
            <ToastProvider>{page}</ToastProvider>
          </SiteAppProvider>
        </AuthContext.Provider>
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe("HomePage shared links", () => {
  it("counts a shared link's visit on the page itself, but not in a copy of it", () => {
    const sid = jest.spyOn(utilsModule, "useSidFromParams");
    renderHomePage(
      <TasksHomePreview copy={DrawnCopy.First} completedActionId={1} />,
    );
    expect(sid).not.toHaveBeenCalled();
    renderHomePage();
    expect(sid).toHaveBeenCalled();
  });
});

describe("a copy of HomePage", () => {
  const renderCopy = (onReady?: () => void) =>
    renderHomePage(
      <TasksHomePreview
        copy={DrawnCopy.First}
        completedActionId={null}
        onReady={onReady}
      />,
    );

  it("says it is ready once the tasks have loaded, or failed to", () => {
    const onReady = jest.fn();
    actions = null;
    renderCopy(onReady).unmount();
    expect(onReady).not.toHaveBeenCalled();

    actionsFailure = { onRetry: () => {}, retrying: false };
    renderCopy(onReady).unmount();
    expect(onReady).toHaveBeenCalledTimes(1);

    actionsFailure = null;
    actions = [];
    renderCopy(onReady);
    expect(onReady).toHaveBeenCalledTimes(2);
  });

  it("tracks no view of a follow-up form the page itself would, nor saves a draft of it", async () => {
    const capture = jest.spyOn(analyticsModule, "captureEvent");
    const queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity } },
    });
    queryClient.setQueryData(queryKeys.taskForm(131), {
      id: 131,
      title: "Follow-up",
      formSnapshotId: 1,
      schema: {
        pages: [
          {
            id: "p1",
            fields: [{ id: "n", type: "input", kind: "text", label: "Note" }],
          },
        ],
        outputViews: [],
      },
    });
    actions = [
      makeAction({
        id: 11,
        viewer: makeViewer({ relation: "completed" }),
        followUpForms: [
          {
            id: 31,
            name: "Follow-up",
            startDate: "2020-01-01T00:00:00.000Z",
            endDate: null,
            instructions: null,
            actionId: 11,
            formId: 131,
          },
        ],
      }),
    ];
    const viewed = () =>
      capture.mock.calls.filter(
        ([event]) => event === AnalyticsEvent.FormPageViewed,
      ).length;
    localStorage.clear();

    const copy = renderHomePage(
      <TasksHomePreview copy={DrawnCopy.First} completedActionId={null} />,
      queryClient,
    );
    await screen.findByLabelText("Note");
    expect(viewed()).toBe(0);
    expect(localStorage.length).toBe(0);
    copy.unmount();

    renderHomePage(<HomePage />, queryClient);
    await screen.findByLabelText("Note");
    expect(viewed()).toBe(1);
  });
});

describe("HomePage task list", () => {
  it("lists the upcoming tasks when every task sits past the current week", () => {
    actions = [
      makeAction({ id: 1, name: "Far task", events: deadlineInDays(21) }),
    ];

    renderHomePage();

    expect(screen.queryByText("Upcoming")).not.toBeNull();
    expect(screen.queryByText("Far task")).not.toBeNull();
  });

  it("lists the upcoming tasks when an away task holds the week at 7 days", () => {
    actions = [
      makeAction({
        id: 2,
        name: "Away task",
        awayStatus: "away_currently",
        viewer: makeViewer({ away: "away_currently" }),
        events: deadlineInDays(3),
      }),
      makeAction({ id: 3, name: "Visible task", events: deadlineInDays(10) }),
    ];

    renderHomePage();

    expect(screen.queryByText("Upcoming")).not.toBeNull();
    expect(screen.queryByText("Visible task")).not.toBeNull();
  });
});

describe("HomePage resizing", () => {
  it("keeps the current task card mounted and moves updates to the sidebar when the window crosses the two-column width", () => {
    happyDOM.setViewport({ width: 1024 });
    let mounts = 0;
    jest.spyOn(largeActionCardModule, "default").mockImplementation(() => {
      useEffect(() => {
        mounts += 1;
      }, []);
      return <div />;
    });
    actions = [makeAction({ id: 1, name: "Task", events: deadlineInDays(3) })];

    renderHomePage();
    expect(mounts).toBe(1);
    expect(screen.queryByText("Updates carousel")).not.toBeNull();
    expect(screen.queryByText("Updates sidebar")).toBeNull();

    try {
      act(() => happyDOM.setViewport({ width: 1280 }));
      // The sidebar's updates, so a breakpoint that moved out of 1024..1280
      // fails here rather than leaving the test exercising nothing.
      expect(screen.queryByText("Updates sidebar")).not.toBeNull();
      expect(screen.queryByText("Updates carousel")).toBeNull();
      expect(mounts).toBe(1);
    } finally {
      happyDOM.setViewport({ width: 1024 });
    }
  });

  it("keeps side padding outside the max-width column", () => {
    renderHomePage();

    const column = screen.getByText("Tasks").closest(".max-w-3xl");
    expect(column?.className).not.toContain("px-4");
    expect(column?.className).not.toContain("xl:px-0");
    expect(column?.parentElement?.className).toContain("px-4");
    expect(column?.parentElement?.className).not.toContain("max-w-3xl");
  });
});

describe("HomePage current-week summary", () => {
  it("counts every current-week task but only the required minutes", () => {
    actions = [
      makeAction({
        id: 4,
        name: "Required task",
        timeEstimate: 10,
        events: deadlineInDays(3),
      }),
      makeAction({
        id: 5,
        name: "Optional task",
        optional: true,
        timeEstimate: 40,
        events: deadlineInDays(3),
      }),
    ];

    renderHomePage();

    const summary = screen.getByText(/left/).closest("p");
    expect(summary?.textContent).toBe("2 left (10 minutes required)");
    expect(summary?.className).toContain("ml-auto");
    expect(summary?.className).toContain("text-zinc-600");
    expect(screen.getByText("2 left").className).toContain("text-green");
    expect(screen.getByText("Tasks").className).toContain("text-zinc-500");
    expect(summary?.parentElement).toBe(
      screen.getByText("Tasks").parentElement,
    );
  });
});

describe("HomePage general updates", () => {
  it("offers a retry when general updates fail to load", () => {
    const retry = jest.fn();
    generalUpdatesFailure = { onRetry: retry, retrying: false };

    renderHomePage();
    fireEvent.click(screen.getByText("Try again"));

    screen.getByText("Couldn't load general updates.");
    expect(retry).toHaveBeenCalledTimes(1);
  });
});

describe("HomePage task list failure", () => {
  it("offers a retry when the task list fails to load", () => {
    const retry = jest.fn();
    actions = null;
    actionsFailure = { onRetry: retry, retrying: false };

    renderHomePage();
    fireEvent.click(screen.getByText("Try again"));

    screen.getByText("Couldn't load your tasks.");
    expect(retry).toHaveBeenCalledTimes(1);
  });
});

describe("HomePage deadline refusal", () => {
  it("toasts the deadline message under the task's name and reloads without scrolling to the top", () => {
    actions = [
      makeAction({ id: 6, name: "Late task", events: deadlineInDays(3) }),
    ];
    jest
      .spyOn(largeActionCardModule, "default")
      .mockImplementation(({ onDeadlinePassed }) => (
        <button onClick={onDeadlinePassed}>Submit late</button>
      ));
    const invalidateActions = jest.fn();
    jest
      .spyOn(actionsListPageModule, "useInvalidateActions")
      .mockReturnValue(invalidateActions);
    const scrollTo = jest.spyOn(window, "scrollTo").mockImplementation();

    renderHomePage();
    fireEvent.click(screen.getByText("Submit late"));

    screen.getByText(MEMBER_ACTION_DEADLINE_PASSED);
    screen.getByRole("heading", { name: "Late task" });
    expect(invalidateActions).toHaveBeenCalledTimes(1);
    expect(scrollTo).not.toHaveBeenCalled();
  });
});

describe("HomePage dismissal refusal", () => {
  it("says the dismissal failed when the server refuses it", async () => {
    actions = [
      makeAction({ id: 7, optional: true, events: deadlineInDays(3) }),
    ];
    handleDismissAction = () =>
      Promise.reject({ statusCode: 500, message: "Internal server error" });
    jest
      .spyOn(largeActionCardModule, "default")
      .mockImplementation(({ dismissProps }) => (
        <button onClick={dismissProps?.onDismiss}>Dismiss</button>
      ));

    renderHomePage();
    fireEvent.click(screen.getByText("Dismiss"));

    await screen.findByText(dismissActionErrorMessage(undefined));
  });
});

describe("HomePage task progress", () => {
  it("shows the progress of an open task form, linked to its task", async () => {
    actions = [makeAction({ id: 8, name: "Petition", taskFormId: 70 })];
    jest
      .spyOn(aggregateViewsModule, "useTaskFormsAggregateViews")
      .mockReturnValue({
        70: [
          {
            kind: "progressbar",
            id: "signatures",
            title: "Signatures gathered",
            caption: "",
            numerator: { type: "number", value: 1 },
            denominator: { type: "number", value: 2 },
            displayType: "number",
          },
        ],
      });

    renderHomePage();

    const title = await screen.findByText("Signatures gathered");
    expect(title.closest("a")?.getAttribute("href")).toBe("/actions/8");
  });
});

describe("HomePage task selection", () => {
  it("opens the task the member picks from the list", () => {
    actions = [
      makeAction({ id: 9, name: "First task", events: deadlineInDays(3) }),
      makeAction({ id: 10, name: "Second task", events: deadlineInDays(4) }),
    ];
    jest
      .spyOn(largeActionCardModule, "default")
      .mockImplementation(({ action }) => <p>Open: {action.name}</p>);

    renderHomePage();
    screen.getByText("Open: First task");
    fireEvent.click(screen.getByText("Second task"));

    screen.getByText("Open: Second task");
  });

  it("opens the follow-up form the member picks under a completed task", () => {
    const followUpForm = (id: number, startDate: string) => ({
      id,
      name: `Follow-up ${id}`,
      startDate,
      endDate: null,
      instructions: null,
      actionId: 11,
      formId: 100 + id,
    });
    actions = [
      makeAction({
        id: 11,
        viewer: makeViewer({ relation: "completed" }),
        followUpForms: [
          followUpForm(31, "2020-01-02T00:00:00.000Z"),
          followUpForm(32, "2020-01-01T00:00:00.000Z"),
        ],
      }),
    ];
    jest
      .spyOn(taskNavigatorRowModule, "TaskNavigatorCompletedRow")
      .mockImplementation(({ followUpForms, onSelectFollowUp }) => (
        <>
          {followUpForms.map((form) => (
            <button key={form.id} onClick={() => onSelectFollowUp(form.id)}>
              {form.name}
            </button>
          ))}
        </>
      ));
    jest
      .spyOn(followUpFormPanelModule, "default")
      .mockImplementation(({ followUpForm }) => (
        <p>Open: {followUpForm.name}</p>
      ));

    renderHomePage();
    screen.getByText("Open: Follow-up 31");
    fireEvent.click(screen.getByText("Follow-up 32"));

    screen.getByText("Open: Follow-up 32");
  });
});

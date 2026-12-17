import { type ActionDto } from "@alliance/shared/client";
import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { TaskFlowReturnProvider } from "@alliance/shared/lib/TaskFlowReturnContext";
import { makeAction, makeViewer } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import { ToastProvider } from "@alliance/sharedweb/ui/ToastProvider";
import { onlineManager } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, onTestFinished } from "bun:test";
import { MemoryRouter } from "react-router";
import { AuthContext } from "../../lib/AuthContext";
import { testAuthUser } from "../../stories/testData";
import { authValue } from "../../testing/authValue";
import TasksHomePreview from "./TasksHomePreview";

enum Part {
  Tasks = "tasks",
  GeneralUpdates = "general updates",
  Updates = "recent updates",
  Feed = "feed",
  Progress = "progress bars",
  Form = "form it opens on",
  Values = "values that form's conditions read",
  City = "member's city",
}

const FOLLOW_UP = makeAction({
  id: 11,
  taskFormId: 130,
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
});
const STAFF_DRAFT = makeAction({
  id: 12,
  taskFormId: 140,
  viewer: makeViewer({ staffPreview: true }),
});

const schema = {
  pages: [
    {
      id: "p1",
      visibleIfFormula: {
        conditions: { c1: { kind: "completedActionCount", atLeast: 1 } },
        formula: "c1",
      },
      fields: [],
    },
  ],
  outputViews: [],
};
/** Two pages with headers, so the flow's card outlines its steps. */
const steppedSchema = {
  pages: ["Step one", "Step two"].map((text) => ({
    ...schema.pages[0],
    id: text,
    fields: [{ id: `h-${text}`, type: "display", kind: "header", text }],
  })),
  outputViews: [],
};
/** A page for everyone that names the member's city, and one behind a condition. */
const citySchema = {
  pages: [
    {
      id: "city",
      fields: [
        { id: "city", type: "display", kind: "userLocation", title: "City" },
      ],
    },
    schema.pages[0],
  ],
  outputViews: [],
};
let served: unknown;
let valuesStatus: number;

let listed: ActionDto[];
let held: { part: Part | null; status: number; release: Promise<void> };
const answer = async (part: Part, body: unknown) => {
  if (held.part !== part) return Response.json(body);
  await held.release;
  return Response.json(body, { status: held.status });
};

serveApi(
  routes({
    "GET /actions/loggedIn": () => answer(Part.Tasks, listed),
    "GET /actions/generalUpdates/unread": () => answer(Part.GeneralUpdates, []),
    "GET /actions/updates": () => answer(Part.Updates, []),
    "GET /actions/homeFeed": () => answer(Part.Feed, []),
    "GET /tasks/aggregateViews/:id": () =>
      answer(Part.Progress, { aggregateViews: [] }),
    "GET /tasks/slug/:id": ({ params }) =>
      answer(Part.Form, {
        id: Number(params.id),
        title: "Form",
        formSnapshotId: 1,
        schema: served,
      }),
    "GET /user/myvisibilitycontext": () =>
      valuesStatus === 200
        ? answer(Part.Values, {
            userHasCity: true,
            userPropertyHasValue: {},
            firstContractSignedAt: null,
            completedActionCount: 1,
            groupIds: [],
            reviewedKoraTranscript: false,
          })
        : Response.json({ message: "nope" }, { status: valuesStatus }),
    "GET /user/mylocation": () => answer(Part.City, { city: null }),
    "GET /tasks/formDraft/:id": () => Response.json({}),
    "GET /tasks/myResponse/:id": () => new Response(null, { status: 404 }),
    "GET /actions/friendActivity/:id": () => Response.json([]),
    "GET /tasks/draft/:id": () => Response.json({}),
    "GET /notifs": () => Response.json([]),
  }),
);

beforeEach(() => {
  listed = [FOLLOW_UP];
  served = schema;
  valuesStatus = 200;
  held = { part: null, status: 200, release: Promise.resolve() };
});

const hold = (part: Part, status: number) => {
  let release = () => {};
  held = {
    part,
    status,
    release: new Promise((resolve) => {
      release = resolve;
    }),
  };
  return release;
};

const renderCopy = (queries?: Parameters<typeof queryWrapper>[0]) => {
  const drawn = { now: false };
  const { wrapper: Queries } = queryWrapper(queries);
  const page = (copy: DrawnCopy) => (
    <Queries>
      <MemoryRouter>
        <SiteAppProvider>
          <AuthContext.Provider
            value={authValue({
              user: { ...testAuthUser, hasActiveContract: true },
            })}
          >
            <ToastProvider>
              <TaskFlowReturnProvider>
                <TasksHomePreview
                  key={copy}
                  copy={copy}
                  completedActionId={1}
                  onDrawn={(now) => {
                    drawn.now = now;
                  }}
                />
              </TaskFlowReturnProvider>
            </ToastProvider>
          </AuthContext.Provider>
        </SiteAppProvider>
      </MemoryRouter>
    </Queries>
  );
  const view = render(page(DrawnCopy.First));
  return {
    ...view,
    drawn,
    repeat: () => view.rerender(page(DrawnCopy.Repeat)),
  };
};
const settle = () => act(() => new Promise((r) => setTimeout(r, 100)));

const parts = Object.values(Part).filter((part) => part !== Part.City);
it.each([
  ...parts.map((part) => ({ part, status: 200, ends: "loads" })),
  ...parts.map((part) => ({ part, status: 500, ends: "fails" })),
])("has drawn once the $part $ends", async ({ part, status }) => {
  const release = hold(part, status);
  const { drawn } = renderCopy();
  await settle();
  expect(drawn.now).toBe(false);

  release();
  // Past the second try a form's conditions get.
  await waitFor(() => expect(drawn.now).toBe(true), { timeout: 3000 });
});

it.each([
  ...parts.map((part) => ({ part, name: part, action: FOLLOW_UP })),
  { part: Part.Form, name: "staff draft's form", action: STAFF_DRAFT },
])(
  "stays drawn while a failed $name is tried again as the member comes back",
  async ({ part, action }) => {
    listed = [action];
    hold(part, 500)();
    const { drawn } = renderCopy();
    await waitFor(() => expect(drawn.now).toBe(true), { timeout: 3000 });

    const release = hold(part, 200);
    act(() => void window.dispatchEvent(new Event("visibilitychange")));
    await settle();
    expect(drawn.now).toBe(true);
    release();
    await settle();
  },
);

it.each([Part.Feed, Part.GeneralUpdates])(
  "waits for the %s while the member is offline",
  async (part) => {
    onTestFinished(() => onlineManager.setOnline(true));
    const release = hold(part, 200);
    const { drawn } = renderCopy({ retry: 1, retryDelay: 0 });
    await settle();
    onlineManager.setOnline(false);
    held = { ...held, status: 500 };
    release();
    await settle();
    expect(drawn.now).toBe(false);

    held = { part: null, status: 200, release: Promise.resolve() };
    act(() => onlineManager.setOnline(true));
    await waitFor(() => expect(drawn.now).toBe(true));
  },
);

it("waits for the form of a staff draft the page opens on", async () => {
  listed = [STAFF_DRAFT];
  const release = hold(Part.Form, 200);
  const { drawn } = renderCopy();
  await settle();
  expect(drawn.now).toBe(false);

  release();
  await waitFor(() => expect(drawn.now).toBe(true));
});

it("waits for the steps of a staff draft the page opens on", async () => {
  listed = [STAFF_DRAFT];
  served = steppedSchema;
  const release = hold(Part.Values, 200);
  const { drawn } = renderCopy();
  await settle();
  expect(drawn.now).toBe(false);

  release();
  await waitFor(() => expect(drawn.now).toBe(true));
  expect(screen.getByText("Step one")).toBeTruthy();
});

it("waits for the city a form names even though its conditions couldn't load", async () => {
  served = citySchema;
  valuesStatus = 403;
  const release = hold(Part.City, 200);
  const { drawn } = renderCopy();
  await settle();
  expect(drawn.now).toBe(false);

  release();
  await waitFor(() => expect(drawn.now).toBe(true));
});

it("repeats a form whose conditions couldn't load as it was drawn", async () => {
  valuesStatus = 403;
  const { drawn, repeat } = renderCopy();
  await waitFor(() => expect(drawn.now).toBe(true));
  const shown = screen.getByRole("button", { name: "Submit", hidden: true });

  valuesStatus = 200;
  hold(Part.Values, 200);
  repeat();
  expect(shown.isConnected).toBe(false);
  expect(
    screen.getByRole("button", { name: "Submit", hidden: true }),
  ).toBeTruthy();
});

it("no longer counts as drawn once it is gone", async () => {
  const { drawn, unmount } = renderCopy();
  await waitFor(() => expect(drawn.now).toBe(true));
  unmount();
  expect(drawn.now).toBe(false);
});

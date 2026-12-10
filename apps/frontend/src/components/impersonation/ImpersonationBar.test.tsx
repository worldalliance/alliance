import { client } from "@alliance/shared/client/client.gen";
import { createClientConfig } from "@alliance/shared/lib/hey-api";
import { makeUser } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  onTestFinished,
  spyOn,
} from "bun:test";
import { ImpersonationBar } from "./ImpersonationBar";
import { useImpersonatedPage, ViewedSession } from "./useImpersonation";

declare const happyDOM: { setURL: (url: string) => void };

const APP = "https://staging.alliance.test/tasks";
const ADMIN = "https://admin.staging.alliance.test";

const viewing = makeUser({ id: 104, name: "Member Lulu Fernwhistle" });

let restored: boolean;
let stopBody: BodyInit | null;
let stopStatus: number;
let stopGate: Promise<void>;
let session: { userId: number; isImpersonation: boolean };
let sessionStatus: number;
let sessionGate: Promise<void>;
let sessionReads: number;
let stops: number;
let assign: Mock<(url: string | URL) => void>;
let reload: Mock<() => void>;

const api = serveApi(
  routes({
    "GET /auth/session": async () => {
      sessionReads += 1;
      const answer = session;
      const status = sessionStatus;
      await sessionGate;
      return Response.json(answer, { status });
    },
    "POST /auth/impersonate/stop": async ({ request }) => {
      stops += 1;
      const { viewedId } = await request.json();
      await stopGate;
      if (!session.isImpersonation || viewedId !== session.userId) {
        return Response.json({ message: "Changed" }, { status: 409 });
      }
      if (stopStatus !== 200) {
        return Response.json({ message: "Failed" }, { status: stopStatus });
      }
      session = { userId: 7, isImpersonation: false };
      return new Response(stopBody ?? JSON.stringify({ restored }), {
        headers: { "Content-Type": "application/json" },
      });
    },
  }),
);

beforeEach(() => {
  happyDOM.setURL(APP);
  restored = true;
  stopBody = null;
  stopStatus = 200;
  stopGate = Promise.resolve();
  stops = 0;
  session = { userId: 104, isImpersonation: true };
  sessionStatus = 200;
  sessionGate = Promise.resolve();
  sessionReads = 0;
  assign = spyOn(window.location, "assign").mockImplementation(() => {});
  reload = spyOn(window.location, "reload").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  assign.mockRestore();
  reload.mockRestore();
  happyDOM.setURL("http://localhost:3000/");
});

const endSession = () =>
  fireEvent(window, new CustomEvent("auth:unauthorized"));

const me = { user: viewing, isImpersonation: true };

const Page = () => {
  const page = useImpersonatedPage(me);
  return page && <ImpersonationBar user={page.member} session={page.session} />;
};

const show = () => render(<Page />, { wrapper: queryWrapper().wrapper });

const restoreFromBfcache = () => {
  const restoredPage = new Event("pageshow");
  Object.defineProperty(restoredPage, "persisted", { value: true });
  fireEvent(window, restoredPage);
};

it("says who the admin is viewing as", () => {
  show();
  expect(
    screen.getByRole("region", { name: "Impersonation" }).textContent,
  ).toContain("Viewing as Member Lulu Fernwhistle #104");
});

it("goes back to the member's admin page on the domain the app was loaded on", async () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  await waitFor(() =>
    expect(assign).toHaveBeenCalledWith(`${ADMIN}/members/104`),
  );
});

it("sends an admin who can't be restored to sign in", async () => {
  restored = false;
  show();
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  await waitFor(() => expect(assign).toHaveBeenCalledWith("/login"));
});

it("stays when going back fails, and tries again", async () => {
  stopStatus = 500;
  show();
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Couldn't go back to admin.",
  );
  expect(assign).not.toHaveBeenCalled();
  stopStatus = 200;
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() =>
    expect(assign).toHaveBeenCalledWith(`${ADMIN}/members/104`),
  );
});

const settled = () => act(() => Bun.sleep(0));

const answeringSaves = () => {
  const saves = { count: 0 };
  api.alsoServing({
    "PUT /tasks/formDraft/1": () => {
      saves.count += 1;
      return Response.json({});
    },
  });
  client.setConfig({
    fetch: createClientConfig({ fetch: client.getConfig().fetch }).fetch,
  });
  return saves;
};

it("holds what the page saves while going back, until that fails", async () => {
  const saves = answeringSaves();
  let release = () => {};
  stopGate = new Promise((resolve) => (release = resolve));
  stopStatus = 500;
  show();
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  await waitFor(() => expect(stops).toBe(1));
  const save = client.put({ url: "/tasks/formDraft/1" });
  await settled();
  expect(saves.count).toBe(0);
  release();
  await save;
  expect(saves.count).toBe(1);
  await screen.findByText(/^Couldn't go back/);
});

it.each([
  [
    "never arrives whole",
    new ReadableStream({
      start: (body) => body.error(new TypeError("Failed to fetch")),
    }),
  ],
  ["isn't JSON", "{"],
])(
  "reloads, saving nothing, after going back with an answer that %s",
  async (_, body) => {
    stopBody = body;
    const saves = answeringSaves();
    show();
    fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
    await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
    void client.put({ url: "/tasks/formDraft/1" });
    await settled();
    expect(saves.count).toBe(0);
  },
);

it("reloads, saving nothing, when another tab has changed the session", async () => {
  session = { userId: 121, isImpersonation: true };
  const saves = answeringSaves();
  show();
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  await waitFor(() => expect(stops).toBe(1));
  void client.put({ url: "/tasks/formDraft/1" });
  await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  await settled();
  expect(saves.count).toBe(0);
  expect(assign).not.toHaveBeenCalled();
  expect(screen.queryByText(/^Couldn't/)).toBeNull();
});

it("keeps a page Back restores that it didn't leave for admin", () => {
  show();
  restoreFromBfcache();
  expect(reload).not.toHaveBeenCalled();
});

it("goes back once when pressed twice", async () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  fireEvent.click(screen.getByRole("button", { name: "Going back…" }));
  await waitFor(() => expect(assign).toHaveBeenCalledTimes(1));
  expect(stops).toBe(1);
});

it("reloads when Back restores the page it left for admin", async () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  await waitFor(() => expect(assign).toHaveBeenCalledTimes(1));
  fireEvent(window, new Event("pageshow"));
  expect(reload).not.toHaveBeenCalled();
  restoreFromBfcache();
  expect(reload).toHaveBeenCalledTimes(1);
});

it("goes back to admin once when several requests find the member's session ended", async () => {
  show();
  act(() => {
    endSession();
    endSession();
  });
  await waitFor(() =>
    expect(assign).toHaveBeenCalledWith(`${ADMIN}/members/104`),
  );
  expect(stops).toBe(1);
});

it("says so when it can't go back once the member's session ends, and tries again", async () => {
  stopStatus = 503;
  show();
  endSession();
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Couldn't go back to admin.",
  );
  expect(assign).not.toHaveBeenCalled();
  stopStatus = 200;
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await waitFor(() =>
    expect(assign).toHaveBeenCalledWith(`${ADMIN}/members/104`),
  );
});

it("reloads when the session that ended is one another tab has changed", async () => {
  session = { userId: 121, isImpersonation: true };
  show();
  endSession();
  await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
  expect(assign).not.toHaveBeenCalled();
});

const MOVED = "Session changed in another tab.";

const notice = () => screen.queryByRole("alert")?.textContent ?? null;

const showChecked = async () => {
  show();
  await waitFor(() => expect(sessionReads).toBe(1));
  await settled();
};

describe.each([
  ["focus", () => fireEvent.focus(window)],
  [
    "becoming visible",
    () => fireEvent(document, new Event("visibilitychange", { bubbles: true })),
  ],
])("on %s", (_, returnToTab) => {
  it("goes on naming the member while the session is still theirs", async () => {
    await showChecked();
    returnToTab();
    await waitFor(() => expect(sessionReads).toBe(2));
    await settled();
    expect(screen.getByText("Member Lulu Fernwhistle")).toBeTruthy();
    expect(notice()).toBeNull();
  });

  it.each([
    ["switched to another member", { userId: 121, isImpersonation: true }],
    ["gone back to admin", { userId: 7, isImpersonation: false }],
    ["gone back to the same account", { userId: 104, isImpersonation: false }],
  ])(
    "says so, and offers only a reload, once another tab has %s",
    async (_, moved) => {
      await showChecked();
      const back = screen.getByRole("button", { name: "Back to admin" });
      back.focus();
      session = moved;
      returnToTab();
      await waitFor(() => expect(notice()).toBe(MOVED));
      expect(screen.queryByText("Member Lulu Fernwhistle")).toBeNull();
      expect(document.activeElement).toBe(back);
      expect(back.textContent).toBe("Reload");
      fireEvent.click(back);
      expect(reload).toHaveBeenCalledTimes(1);
      await settled();
      expect(stops).toBe(0);
    },
  );

  it("says so once another tab has signed out, and still goes back", async () => {
    await showChecked();
    sessionStatus = 401;
    returnToTab();
    await waitFor(() => expect(notice()).toBe("Session ended."));
    fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
    await waitFor(() => expect(assign).toHaveBeenCalledTimes(1));
  });

  it("goes by the answer asked for last, not one still under way", async () => {
    let release = () => {};
    sessionGate = new Promise((resolve) => (release = resolve));
    show();
    await waitFor(() => expect(sessionReads).toBe(1));
    session = { userId: 121, isImpersonation: true };
    sessionGate = Promise.resolve();
    returnToTab();
    await waitFor(() => expect(notice()).toBe(MOVED));
    release();
    await settled();
    expect(notice()).toBe(MOVED);
  });
});

it("goes on saying the session changed, without asking again, and only reloads", async () => {
  await showChecked();
  const theirs = session;
  session = { userId: 121, isImpersonation: true };
  fireEvent.focus(window);
  await waitFor(() => expect(notice()).toBe(MOVED));
  session = theirs;
  fireEvent.focus(window);
  await settled();
  expect(sessionReads).toBe(2);
  expect(notice()).toBe(MOVED);
  endSession();
  expect(reload).toHaveBeenCalledTimes(1);
  await settled();
  expect(stops).toBe(0);
});

it("offers the reload even while going back waits for an answer", async () => {
  await showChecked();
  let answerCheck = () => {};
  sessionGate = new Promise((resolve) => (answerCheck = resolve));
  let answerStop = () => {};
  stopGate = new Promise((resolve) => (answerStop = resolve));
  session = { userId: 121, isImpersonation: true };
  fireEvent.focus(window);
  await waitFor(() => expect(sessionReads).toBe(2));
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  answerCheck();
  const button = await screen.findByRole("button", { name: "Reload" });
  expect(button.getAttribute("aria-disabled")).toBe("false");
  fireEvent.click(button);
  expect(reload).toHaveBeenCalledTimes(1);
  answerStop();
  await settled();
});

it("asks nothing when the admin leaves the tab", async () => {
  await showChecked();
  Object.defineProperty(document, "visibilityState", {
    value: "hidden",
    configurable: true,
  });
  onTestFinished(
    () => void Reflect.deleteProperty(document, "visibilityState"),
  );
  fireEvent(document, new Event("visibilitychange"));
  await settled();
  expect(sessionReads).toBe(1);
});

it("drops a failure to go back once another tab has changed the session", async () => {
  stopStatus = 500;
  await showChecked();
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  await screen.findByRole("button", { name: "Try again" });
  session = { userId: 121, isImpersonation: true };
  fireEvent.focus(window);
  await screen.findByRole("button", { name: "Reload" });
  expect(notice()).toBe(MOVED);
});

it("offers only a reload on a page loaded as the admin once the app loads the member", () => {
  const own = { user: makeUser({ id: 7 }), isImpersonation: false };
  const { result, rerender } = renderHook(useImpersonatedPage, {
    initialProps: own,
    wrapper: queryWrapper().wrapper,
  });
  expect(result.current).toBeNull();
  rerender(me);
  expect(result.current).toEqual({
    member: viewing,
    session: ViewedSession.Moved,
  });
});

it("doesn't take the app signing out for another tab's change", async () => {
  const { result, rerender } = renderHook(
    (loaded: typeof me | undefined) => useImpersonatedPage(loaded),
    { initialProps: me, wrapper: queryWrapper().wrapper },
  );
  rerender(undefined);
  await settled();
  expect(result.current?.session).toBe(ViewedSession.Open);
});

it("goes on saying the session ended while it asks again, and when that fails", async () => {
  const logged = spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => logged.mockRestore());
  sessionStatus = 401;
  show();
  await waitFor(() => expect(notice()).toBe("Session ended."));
  let release = () => {};
  sessionGate = new Promise((resolve) => (release = resolve));
  sessionStatus = 502;
  fireEvent.focus(window);
  await waitFor(() => expect(sessionReads).toBe(2));
  expect(notice()).toBe("Session ended.");
  release();
  await waitFor(() => expect(logged).toHaveBeenCalledTimes(1));
  expect(notice()).toBe("Session ended.");
});

it.each([
  ["fails", () => Response.json({ message: "Failed" }, { status: 502 })],
  ["names no session", () => Response.json({})],
])("logs a check that %s, and leaves the bar as it was", async (_, answer) => {
  const logged = spyOn(console, "error").mockImplementation(() => {});
  onTestFinished(() => logged.mockRestore());
  api.alsoServing({ "GET /auth/session": answer });
  show();
  await waitFor(() => expect(logged).toHaveBeenCalledTimes(1));
  expect(notice()).toBeNull();
  expect(screen.getByText("Member Lulu Fernwhistle")).toBeTruthy();
});

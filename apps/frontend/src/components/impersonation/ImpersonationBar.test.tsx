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
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, type Mock, spyOn } from "bun:test";
import { ImpersonationBar } from "./ImpersonationBar";

declare const happyDOM: { setURL: (url: string) => void };

const APP = "https://staging.alliance.test/tasks";
const ADMIN = "https://admin.staging.alliance.test";

const viewing = makeUser({ id: 104, name: "Member Lulu Fernwhistle" });

let session: { userId: number; isImpersonation: boolean };
let restored: boolean;
let stopBody: BodyInit | null;
let stopStatus: number;
let stopGate: Promise<void>;
let stops: number;
let assign: Mock<(url: string | URL) => void>;
let reload: Mock<() => void>;

const api = serveApi(
  routes({
    "GET /auth/session": () => Response.json(session),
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
  session = { userId: viewing.id, isImpersonation: true };
  restored = true;
  stopBody = null;
  stopStatus = 200;
  stopGate = Promise.resolve();
  stops = 0;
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

const show = () => {
  const { wrapper } = queryWrapper();
  return render(<ImpersonationBar user={viewing} />, { wrapper });
};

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
  expect(screen.queryByRole("alert")).toBeNull();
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

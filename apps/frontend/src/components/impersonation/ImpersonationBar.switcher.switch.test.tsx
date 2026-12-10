import { client } from "@alliance/shared/client/client.gen";
import { createClientConfig } from "@alliance/shared/lib/hey-api";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it } from "bun:test";
import {
  findAna,
  openSwitcher,
  other,
  refused,
  search,
  serveSwitcher,
} from "./ImpersonationBar.switcher.testing";
import { viewing } from "./ImpersonationBar.testing";

const { api, server } = serveSwitcher();

it("switches to a member found by name", async () => {
  fireEvent.click(await findAna());
  await waitFor(() => expect(server.assign).toHaveBeenCalledWith("/tasks"));
  expect(server.searched).toContain("ana");
  expect(server.switchedTo).toEqual(["121"]);
});

it("holds a second pick and Back to admin while a switch is under way, and can be closed meanwhile", async () => {
  server.found = [other, { id: 122, name: "Admin Bo Reyes" }];
  let release = () => {};
  server.switchGate = new Promise((resolve) => (release = resolve));
  fireEvent.click(await findAna());
  await waitFor(() => expect(server.switchedTo).toEqual(["121"]));
  expect(screen.getByRole("status").textContent).toBe("Switching…");
  const field = screen.getByLabelText<HTMLInputElement>("Find a member");
  expect(field.readOnly).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: /Admin Bo Reyes/ }));
  const back = screen.getByRole("button", { name: "Back to admin" });
  act(() => back.focus());
  expect(screen.queryByLabelText("Find a member")).toBeNull();
  expect(screen.getByRole("button", { name: "Switching…" })).toBeTruthy();
  fireEvent.click(back);
  release();
  await waitFor(() => expect(server.assign).toHaveBeenCalledWith("/tasks"));
  expect(server.switchedTo).toEqual(["121"]);
  expect(server.stops).toBe(0);
  expect(server.assign).toHaveBeenCalledTimes(1);
});

it("says a switch failed once the switcher is closed, and why when it is opened again", async () => {
  let release = () => {};
  server.switchGate = new Promise((resolve) => (release = resolve));
  server.switchStatus = 403;
  const ana = await findAna();
  fireEvent.click(ana);
  fireEvent.keyDown(ana, { key: "Escape" });
  release();
  const why = "Couldn't switch. Go back to admin first.";
  expect((await screen.findByRole("alert")).textContent).toBe(why);
  const toggle = screen.getByRole("button", { name: "Switch failed" });
  expect(document.activeElement).toBe(toggle);
  act(() => screen.getByRole("button", { name: "Back to admin" }).focus());
  fireEvent.click(toggle);
  expect(screen.getByRole("alert").textContent).toBe(why);
  fireEvent.click(screen.getByRole("button", { name: "Switch" }));
  expect(screen.queryByRole("alert")).toBeNull();
});

it("goes back to admin once when a switch finds the member's session ended", async () => {
  api.alsoServing({ "POST /auth/refresh": () => refused(401) });
  client.setConfig({
    fetch: createClientConfig({ fetch: client.getConfig().fetch }).fetch,
  });
  server.switchStatus = 401;
  fireEvent.click(await findAna());
  await waitFor(() => expect(server.assign).toHaveBeenCalledTimes(1));
  expect(server.assign).toHaveBeenCalledWith(
    "https://admin.staging.alliance.test/members/104",
  );
  expect(server.stops).toBe(1);
  expect(screen.queryByRole("alert")).toBeNull();
});

it.each([
  ["goes back to admin after a switch that failed", 500, 1],
  ["leaves it to a switch that went through", 200, 0],
])(
  "%s, when the member's session was reported ended meanwhile",
  async (_, status, stopsSent) => {
    let release = () => {};
    server.switchGate = new Promise((resolve) => (release = resolve));
    server.switchStatus = status;
    fireEvent.click(await findAna());
    await waitFor(() => expect(server.switchedTo).toEqual(["121"]));
    fireEvent(window, new CustomEvent("auth:unauthorized"));
    release();
    await waitFor(() => expect(server.assign).toHaveBeenCalledTimes(1));
    expect(server.stops).toBe(stopsSent);
    expect(screen.queryByRole("alert")).toBeNull();
  },
);

it("sends no switch picked in the same moment the member's session ends", async () => {
  const ana = await findAna();
  act(() => {
    window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    ana.click();
  });
  await waitFor(() => expect(server.assign).toHaveBeenCalledTimes(1));
  expect(server.stops).toBe(1);
  expect(server.switchedTo).toEqual([]);
});

it("forgets a session reported ended once going back for it has failed", async () => {
  api.alsoServing({
    "POST /auth/impersonate/stop": () => {
      server.stops += 1;
      return refused(503);
    },
  });
  let release = () => {};
  server.switchGate = new Promise((resolve) => (release = resolve));
  server.switchStatus = 500;
  const ana = await findAna();
  fireEvent.click(ana);
  await waitFor(() => expect(server.switchedTo).toHaveLength(1));
  fireEvent(window, new CustomEvent("auth:unauthorized"));
  release();
  await screen.findByRole("button", { name: "Try again" });
  fireEvent.click(ana);
  await screen.findByText("Couldn't switch. Choose the member again.");
  expect(server.switchedTo).toHaveLength(2);
  expect(server.stops).toBe(1);
});

it("reloads when another tab has changed the session by the time of a switch", async () => {
  const ana = await findAna();
  server.session = { userId: 122, isImpersonation: true };
  fireEvent.click(ana);
  await waitFor(() => expect(server.reload).toHaveBeenCalledTimes(1));
  expect(server.assign).not.toHaveBeenCalled();
  expect(screen.queryByRole("alert")).toBeNull();
});

it("recovers from a failed switch", async () => {
  server.switchStatus = 500;
  fireEvent.click(await findAna());
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Couldn't switch. Choose the member again.",
  );
  expect(server.assign).not.toHaveBeenCalled();
  let release = () => {};
  server.switchGate = new Promise((resolve) => (release = resolve));
  fireEvent.click(screen.getByRole("button", { name: /Admin Ana Ortiz #121/ }));
  await waitFor(() => expect(server.switchedTo).toHaveLength(2));
  expect(screen.queryByRole("alert")).toBeNull();
  release();
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  await waitFor(() =>
    expect(server.assign).toHaveBeenCalledWith(
      "https://admin.staging.alliance.test/members/104",
    ),
  );
});

it("searches again when the chosen member's account is gone, and keeps focus in the switcher", async () => {
  server.switchStatus = 400;
  const ana = await findAna();
  ana.focus();
  server.found = [];
  fireEvent.click(ana);
  expect((await screen.findByRole("alert")).textContent).toBe(
    "That account is gone.",
  );
  expect(await screen.findByText("No members match.")).toBeTruthy();
  const field = screen.getByLabelText("Find a member");
  expect(document.activeElement).toBe(field);
  search("nobody");
  expect(screen.queryByRole("alert")).toBeNull();
});

it("leaves focus elsewhere when the chosen member's account is gone", async () => {
  server.switchStatus = 400;
  const ana = await findAna();
  const back = screen.getByRole("button", { name: "Back to admin" });
  fireEvent.click(ana);
  back.focus();
  await screen.findByRole("alert");
  expect(document.activeElement).toBe(back);
});

it("marks the member being viewed, and stays with them when picked", async () => {
  server.found = [{ id: viewing.id, name: "Member Ana Viewed" }];
  openSwitcher();
  search("ana");
  const row = await screen.findByRole("button", { name: /Ana Viewed/ });
  expect(row.getAttribute("aria-current")).toBe("true");
  expect(row.textContent).toContain("(viewing)");
  expect(row.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(row);
  await act(() => Bun.sleep(0));
  expect(server.switchedTo).toEqual([]);
});

const moveSession = async () => {
  server.session = { userId: 7, isImpersonation: false };
  fireEvent.focus(window);
  await screen.findByText(/^Session changed/);
};

it("goes when another tab changes the session, handing its focus to Reload", async () => {
  const ana = await findAna();
  ana.focus();
  await moveSession();
  expect(screen.queryByRole("button", { name: /Admin Ana Ortiz/ })).toBeNull();
  expect(screen.queryByRole("button", { name: "Switch" })).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Reload" }),
  );
});

it("goes when the session ends, handing its focus to Back to admin", async () => {
  const ana = await findAna();
  ana.focus();
  api.alsoServing({ "GET /auth/session": () => refused(401) });
  fireEvent.focus(window);
  await screen.findByText("Session ended.");
  expect(screen.queryByRole("button", { name: "Switch" })).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Back to admin" }),
  );
});

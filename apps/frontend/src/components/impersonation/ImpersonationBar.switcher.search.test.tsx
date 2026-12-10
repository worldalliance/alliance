import { MEMBER_SEARCH_LIMIT } from "@alliance/common/impersonation";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it, onTestFinished } from "bun:test";
import {
  findAna,
  openSwitcher,
  other,
  search,
  serveSwitcher,
  show,
} from "./ImpersonationBar.switcher.testing";

const { server } = serveSwitcher();

it("offers no results from a search the admin has cleared", async () => {
  await findAna();
  search("");
  expect(screen.queryByRole("button", { name: /Admin Ana Ortiz/ })).toBeNull();
  expect(screen.getByRole("status").textContent).toBe(
    "Type a name or member number.",
  );
});

it("offers no results from an earlier search while the next one loads", async () => {
  await findAna();
  search("an");
  expect(screen.queryByRole("button", { name: /Admin Ana Ortiz/ })).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("Searching…");
});

it("retries a search that failed", async () => {
  server.searchStatus = 500;
  openSwitcher();
  search("ana");
  const retry = await screen.findByRole("button", { name: "Try again" });
  expect(screen.getByRole("status").textContent).toBe("Couldn't load members.");
  server.searchStatus = 200;
  fireEvent.click(retry);
  expect(
    await screen.findByRole("button", { name: /Admin Ana Ortiz/ }),
  ).toBeTruthy();
  expect(document.activeElement).toBe(screen.getByLabelText("Find a member"));
});

it("says a search failed when offline, rather than waiting to be online", async () => {
  onTestFinished(() => onlineManager.setOnline(true));
  onlineManager.setOnline(false);
  server.searchStatus = 500;
  openSwitcher();
  search("ana");
  expect(await screen.findByText("Couldn't load members.")).toBeTruthy();
});

it("offers no retry for a search the server refuses", async () => {
  server.searchStatus = 403;
  openSwitcher();
  search("ana");
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toBe(
      "Couldn't search. Go back to admin first.",
    ),
  );
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
});

it("says when no member matches", async () => {
  openSwitcher();
  search("nobody");
  expect(await screen.findByText("No members match.")).toBeTruthy();
});

it("offers no earlier results for the same search until the server answers again", async () => {
  await findAna();
  const toggle = screen.getByRole("button", { name: "Switch" });
  fireEvent.click(toggle);
  server.searchStatus = 403;
  let release = () => {};
  server.searchGate = new Promise((resolve) => (release = resolve));
  fireEvent.click(toggle);
  search("ana");
  await waitFor(() => expect(server.searched).toEqual(["ana", "ana"]));
  expect(screen.queryByRole("button", { name: /Admin Ana Ortiz/ })).toBeNull();
  expect(screen.getByRole("status").textContent).toBe("Searching…");
  release();
  await waitFor(() =>
    expect(screen.getByRole("status").textContent).toBe(
      "Couldn't search. Go back to admin first.",
    ),
  );
  expect(screen.queryByRole("button", { name: /Admin Ana Ortiz/ })).toBeNull();
});

it("keeps no search once the switcher is closed", async () => {
  const queryClient = show();
  fireEvent.click(screen.getByRole("button", { name: "Switch" }));
  search("ana");
  await screen.findByRole("button", { name: /Admin Ana Ortiz/ });
  const kept = () =>
    queryClient.getQueryData(queryKeys.impersonationCandidates("ana"));
  expect(kept()).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Switch" }));
  await waitFor(() => expect(kept()).toBeUndefined());
});

it("asks again when the last search is typed again before the next one is sent", async () => {
  await findAna();
  search("an");
  search("ana");
  expect(screen.queryByRole("button", { name: /Admin Ana Ortiz/ })).toBeNull();
  await screen.findByRole("button", { name: /Admin Ana Ortiz/ });
  expect(server.searched).toEqual(["ana", "ana"]);
});

it("asks again for a search typed again before its first answer", async () => {
  let release = () => {};
  server.searchGate = new Promise((resolve) => (release = resolve));
  openSwitcher();
  search("ana");
  await waitFor(() => expect(server.searched).toEqual(["ana"]));
  search("nobody");
  await waitFor(() => expect(server.searched).toEqual(["ana", "nobody"]));
  search("ana");
  await waitFor(() =>
    expect(server.searched).toEqual(["ana", "nobody", "ana"]),
  );
  release();
  expect(
    await screen.findByRole("button", { name: /Admin Ana Ortiz/ }),
  ).toBeTruthy();
});

it("keeps its rows, without searching again, when the admin returns to the tab or the connection does", async () => {
  onTestFinished(() => onlineManager.setOnline(true));
  const ana = await findAna();
  fireEvent.blur(screen.getByLabelText("Find a member"), {
    relatedTarget: null,
  });
  fireEvent(document, new Event("visibilitychange", { bubbles: true }));
  act(() => {
    onlineManager.setOnline(false);
    onlineManager.setOnline(true);
  });
  await act(() => Bun.sleep(0));
  expect(server.searched).toEqual(["ana"]);
  expect(ana.isConnected).toBe(true);
});

it("says how many members a search found", async () => {
  await findAna();
  expect(screen.getByRole("status").textContent).toBe("Showing 1 member.");
});

it("says there may be more members than a search lists", async () => {
  server.found = Array.from({ length: MEMBER_SEARCH_LIMIT }, (_, i) => ({
    ...other,
    id: i + 1,
  }));
  openSwitcher();
  search("ana");
  expect(
    await screen.findByText(
      `Showing the first ${MEMBER_SEARCH_LIMIT} members. Type more to narrow them down.`,
    ),
  ).toBeTruthy();
});

import { NodeEnv } from "@alliance/common/node-env";
import { setWebRuntimeConfig } from "@alliance/sharedweb/lib/runtimeConfig";
import { deployedWebRuntimeConfig } from "@alliance/sharedweb/lib/testing/runtimeConfig";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, it } from "bun:test";
import {
  findAna,
  openSwitcher,
  serveSwitcher,
  show,
} from "./ImpersonationBar.switcher.testing";

const { server } = serveSwitcher();

const pressEscape = (from: HTMLElement, init?: { isComposing: boolean }) => {
  let reachedWindow = false;
  const onKeyDown = () => (reachedWindow = true);
  window.addEventListener("keydown", onKeyDown);
  const left = fireEvent.keyDown(from, { key: "Escape", ...init });
  window.removeEventListener("keydown", onKeyDown);
  return { left, reachedWindow };
};

it("closes when the admin goes back to admin instead", async () => {
  await findAna();
  fireEvent.click(screen.getByRole("button", { name: "Back to admin" }));
  expect(screen.queryByLabelText("Find a member")).toBeNull();
  await waitFor(() => expect(server.assign).toHaveBeenCalledTimes(1));
});

it.each([
  ["the search field", () => screen.getByLabelText("Find a member")],
  ["the toggle", () => screen.getByRole("button", { name: "Switch" })],
])("closes the switcher and nothing behind it on Escape from %s", (_, from) => {
  show();
  const toggle = screen.getByRole("button", { name: "Switch" });
  fireEvent.click(toggle);
  expect(pressEscape(from())).toEqual({ left: false, reachedWindow: false });
  expect(screen.queryByLabelText("Find a member")).toBeNull();
  expect(document.activeElement).toBe(toggle);
});

it("stays open, as does what is behind it, on an Escape that cancels an input method's composition", () => {
  openSwitcher();
  const field = screen.getByLabelText("Find a member");
  expect(pressEscape(field, { isComposing: true })).toEqual({
    left: true,
    reachedWindow: false,
  });
  expect(screen.getByLabelText("Find a member")).toBe(field);
});

it("keeps focus on the toggle when a click that doesn't focus it closes the switcher", () => {
  openSwitcher();
  const toggle = screen.getByRole("button", { name: "Switch" });
  expect(document.activeElement).not.toBe(toggle);
  fireEvent.click(toggle);
  expect(screen.queryByLabelText("Find a member")).toBeNull();
  expect(document.activeElement).toBe(toggle);
});

it("leaves Escape alone while the switcher is closed", () => {
  show();
  const toggle = screen.getByRole("button", { name: "Switch" });
  expect(fireEvent.keyDown(toggle, { key: "Escape" })).toBe(true);
});

it("offers no switcher in production, only the way back", () => {
  setWebRuntimeConfig(deployedWebRuntimeConfig(NodeEnv.Production));
  show();
  expect(screen.queryByRole("button", { name: "Switch" })).toBeNull();
  expect(screen.getByRole("button", { name: "Back to admin" })).toBeTruthy();
});

it("keeps Escape working after a click on the panel's blank space", async () => {
  await findAna();
  const panel = screen.getByRole("status").parentElement;
  expect(panel?.tabIndex).toBe(-1);
  panel?.focus();
  fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
  expect(screen.queryByLabelText("Find a member")).toBeNull();
});

it("returns focus to the toggle after a click outside that lands on nothing focusable", async () => {
  await findAna();
  screen.getByLabelText("Find a member").blur();
  fireEvent.click(document.body);
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Switch" }),
  );
});

it("closes when focus moves past it, leaving focus there", async () => {
  await findAna();
  const back = screen.getByRole("button", { name: "Back to admin" });
  act(() => back.focus());
  expect(screen.queryByLabelText("Find a member")).toBeNull();
  expect(document.activeElement).toBe(back);
});

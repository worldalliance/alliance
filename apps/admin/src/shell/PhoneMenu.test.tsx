import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, mock } from "bun:test";
import { MemoryRouter } from "react-router";
import { CountId } from "../places";
import { PhoneMenu } from "./PhoneMenu";

declare const happyDOM: { setViewport: (viewport: { width: number }) => void };

const DESKTOP_WIDTH = window.innerWidth;

beforeEach(() => {
  happyDOM.setViewport({ width: 390 });
});
afterEach(() => {
  cleanup();
  happyDOM.setViewport({ width: DESKTOP_WIDTH });
});

const renderBar = (onOpenPalette = () => {}) =>
  render(
    <MemoryRouter>
      <PhoneMenu
        onOpenPalette={onOpenPalette}
        onOpenShortcuts={() => {}}
        onSignOut={() => {}}
        user={undefined}
        counts={{
          [CountId.NeedsReply]: 0,
          [CountId.WelcomeQueue]: 0,
          [CountId.AwaitingGroup]: 0,
          [CountId.PartnershipResponses]: 0,
        }}
      />
    </MemoryRouter>,
  );

const openMenu = async (onOpenPalette?: () => void) => {
  renderBar(onOpenPalette);
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
  await screen.findByRole("dialog", { name: "Menu" });
};

const closed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

it("closes when a link in it is followed, the current page's included", async () => {
  await openMenu();
  fireEvent.click(screen.getByRole("link", { name: "Home" }));
  await closed();
  fireEvent.click(screen.getByRole("button", { name: "Menu" }));
  fireEvent.click(await screen.findByRole("link", { name: "Members" }));
  await closed();
});

it("closes from its own button", async () => {
  await openMenu();
  fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
  await closed();
});

it("makes way for the palette", async () => {
  const onOpenPalette = mock();
  await openMenu(onOpenPalette);
  fireEvent.click(screen.getByRole("button", { name: "All pages and search" }));
  await closed();
  expect(onOpenPalette).toHaveBeenCalledTimes(1);
});

it("opens search from the bar, without the menu", () => {
  const onOpenPalette = mock();
  renderBar(onOpenPalette);
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(onOpenPalette).toHaveBeenCalledTimes(1);
});

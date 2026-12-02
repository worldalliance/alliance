import { render, screen } from "@testing-library/react";
import { expect, it } from "bun:test";
import { AppDrawerProvider } from "../lib/AppDrawerContext";
import Sidebar from "./Sidebar";

const drawerItems = [
  "Projects",
  "Search",
  "Activity",
  "Invites",
  "Profile",
  "Membership",
  "Settings",
  "Information",
];

it("stacks Information last, directly below the other pages", () => {
  render(
    <AppDrawerProvider isPermanent>
      <Sidebar />
    </AppDrawerProvider>,
  );

  const rows = drawerItems.map((name) => screen.getByText(name));
  for (let index = 1; index < rows.length; index++) {
    expect(
      rows[index - 1].compareDocumentPosition(rows[index]) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  }

  const [settings, information] = ["Settings", "Information"].map(
    (name) => screen.getByText(name).parentElement?.parentElement,
  );
  expect(information?.previousElementSibling).toBe(settings);
  expect(information?.className).toBe(settings?.className);
});

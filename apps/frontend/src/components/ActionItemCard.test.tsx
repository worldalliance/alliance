import type { VisibilityMode } from "@alliance/shared/client";
import { makeAction } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import ActionItemCard from "./ActionItemCard";

serveApi(routes({}));

const renderCard = (visibilityMode: VisibilityMode) =>
  render(
    <MemoryRouter>
      <ActionItemCard
        action={makeAction({ visibilityMode, status: "office_action" })}
      />
    </MemoryRouter>,
    { wrapper: queryWrapper().wrapper },
  );

it("offers a public task's link", () => {
  renderCard("public");
  expect(screen.getByRole("button", { name: "Copy link" })).toBeTruthy();
});

it.each<VisibilityMode>(["all_members", "participating_groups"])(
  "offers no link to a task visible to %s",
  (visibilityMode) => {
    renderCard(visibilityMode);
    expect(screen.getByText("Test action")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Copy link" })).toBeNull();
  },
);

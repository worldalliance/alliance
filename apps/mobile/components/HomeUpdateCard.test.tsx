import type { ActionUpdateDto } from "@alliance/shared/client";
import { act, render, screen } from "@testing-library/react";
import { expect, it } from "bun:test";
import HomeUpdateCard from "./HomeUpdateCard";

const update: ActionUpdateDto = {
  id: 3,
  actionId: 7,
  actionName: "Plant trees",
  actionImage: null,
  title: "Saplings are in",
  schemaSnapshotId: 3,
  cardImage: null,
  date: "2026-03-01T00:00:00.000Z",
  visibleAt: "2026-03-01T00:00:00.000Z",
  shortNotifString: "Saplings are in",
  associatedEventId: null,
  notifyType: "none",
  notifiedAt: null,
  schema: { blocks: [] },
  actionUsersCompleted: 12,
  participantPictures: [],
};

const renderCard = (isNew: boolean) =>
  render(<HomeUpdateCard update={update} isNew={isNew} onOpen={() => {}} />);

it("matches the web card's new chip and leaves out a Read label", () => {
  renderCard(true);

  const chip = screen.getByText("New");
  expect(chip.className).toContain("text-white");
  expect(chip.parentElement?.className).toContain("bg-green");
  expect(screen.queryByText("Read")).toBeNull();
  expect(screen.getByText("Saplings are in")).toBeTruthy();
  expect(screen.getByText("Plant trees")).toBeTruthy();
  expect(screen.getByText("12 members participated")).toBeTruthy();
});

it("omits the new chip once the update is no longer new", () => {
  renderCard(false);
  expect(screen.queryByText("New")).toBeNull();
});

const layOut = (width: number) => {
  act(() => {
    screen
      .getByRole("link")
      .dispatchEvent(new CustomEvent("layout", { detail: width }));
  });
};

it("shows every participant picture above the web card's 20rem cutoff", () => {
  const { container } = render(
    <HomeUpdateCard
      update={{
        ...update,
        participantPictures: [
          "https://example.org/a.webp",
          "https://example.org/b.webp",
        ],
      }}
      isNew={false}
      onOpen={() => {}}
    />,
  );
  const pictures = () => container.querySelectorAll("img");

  layOut(300);
  expect(pictures()).toHaveLength(0);

  layOut(301);
  const shown = pictures();
  expect(shown).toHaveLength(2);
  expect(shown[0]?.parentElement?.className).not.toContain("-ml-2");
  expect(shown[1]?.parentElement?.className).toContain("-ml-2");
});

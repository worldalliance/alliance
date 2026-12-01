import { setEnv } from "@alliance/common/set-env";
import type { ActionUpdateDto } from "@alliance/shared/client";
import { PLAY_MARKER_VIEW_BOX } from "@alliance/shared/lib/actionUpdateCard";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, beforeAll, expect, it } from "bun:test";
import HomeUpdateCard from "./HomeUpdateCard";

const originalPort = process.env.EXPO_PUBLIC_ALLIANCE_API_PORT;
beforeAll(() => setEnv("EXPO_PUBLIC_ALLIANCE_API_PORT", "4005"));
afterAll(() => setEnv("EXPO_PUBLIC_ALLIANCE_API_PORT", originalPort));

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

it("shows a video's still with a play marker, kept when the still fails to load", () => {
  const { container } = render(
    <HomeUpdateCard
      update={{
        ...update,
        schema: {
          blocks: [
            { type: "display", kind: "video", src: "videos/123", videoId: 37 },
          ],
        },
      }}
      isNew={false}
      onOpen={() => {}}
    />,
  );
  const marker = () =>
    container.querySelector(`svg[viewBox="${PLAY_MARKER_VIEW_BOX}"]`);

  const still = container.querySelector("img")!;
  expect(still.getAttribute("src")).toEndWith("/videos/37/poster.jpg");
  expect(marker()).toBeTruthy();

  fireEvent.error(still);
  expect(container.querySelector("img")).toBeNull();
  expect(marker()).toBeTruthy();
});

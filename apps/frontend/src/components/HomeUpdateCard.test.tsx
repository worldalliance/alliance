import type { ActionUpdateDto } from "@alliance/shared/client";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "bun:test";
import { MemoryRouter } from "react-router";
import HomeUpdateCard from "./HomeUpdateCard";

const update: ActionUpdateDto = {
  id: 1,
  actionId: 7,
  actionName: "Plant trees",
  actionImage: "https://example.org/project.jpg",
  title: "Update 1",
  schemaSnapshotId: 1,
  cardImage: null,
  date: "2026-01-01T00:00:00.000Z",
  visibleAt: "2026-01-01T00:00:00.000Z",
  shortNotifString: "Update 1",
  associatedEventId: null,
  notifyType: "none",
  notifiedAt: null,
  schema: {
    blocks: [
      { type: "display", kind: "video", src: "videos/123", videoId: 37 },
    ],
  },
};

const renderCard = () =>
  render(
    <MemoryRouter>
      <HomeUpdateCard update={update} isNew={false} onOpen={() => {}} />
    </MemoryRouter>,
  );

it("shows a video's poster with a play symbol and no player", () => {
  const { container } = renderCard();
  const poster = screen.getByRole("img", { name: "Video" });
  expect(poster.getAttribute("src")).toEndWith("/videos/37/poster.jpg");
  expect(container.querySelector(".lucide-play")).toBeTruthy();
  expect(container.querySelector("video, button")).toBeNull();
});

it("keeps the video's tile and play symbol when its poster fails to load", () => {
  const { container } = renderCard();
  fireEvent.error(screen.getByRole("img", { name: "Video" }));
  expect(container.querySelector("img")).toBeNull();
  expect(screen.getByRole("img", { name: "Video" })).toBeTruthy();
  expect(container.querySelector(".lucide-play")).toBeTruthy();
});

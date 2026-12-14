import type { VideoBlock } from "@alliance/common/forms/display-blocks";
import { act, renderHook } from "@testing-library/react";
import { ToastProvider } from "../../../../ui/ToastProvider";
import { writeBlockFor } from "./perUserContent";
import { forgetLanded, useLandVideo, type VideoTarget } from "./useLandVideo";

let blockId: string;
let block: VideoBlock;
beforeEach(() => {
  blockId = crypto.randomUUID();
  block = { type: "display", kind: "video", id: blockId, src: "" };
});

const openEditor = () =>
  renderHook(
    () =>
      useLandVideo({
        activeUserId: null,
        targetLabel: (userId) => (userId ? `User ${userId}` : "everyone"),
        updateFor: (userId, update) =>
          writeBlockFor({
            block,
            userId,
            update,
            updateCurrent: undefined,
            onUpdate: (updates) => (block = { ...block, ...updates }),
          }),
      }),
    { wrapper: ToastProvider },
  );

const target = (at: number, userId: string | null = null): VideoTarget => ({
  blockId,
  userId,
  src: "",
  videoId: undefined,
  at,
});

it("ends with the later upload, whichever finishes first", () => {
  const { result } = openEditor();
  const earlier = { src: "videos/1", videoId: 1 };
  const later = { src: "videos/2", videoId: 2 };
  act(() => result.current(target(1), earlier));
  act(() => result.current(target(2), later));
  expect(block).toMatchObject(later);

  block = { ...block, src: "", videoId: undefined };
  act(() => result.current(target(2), later));
  act(() => result.current(target(1), earlier));
  expect(block).toMatchObject(later);
});

it("keeps a video the admin chose that another block's upload landed", () => {
  const { result } = openEditor();
  const chosen = { src: "videos/1", videoId: 1 };
  act(() => result.current(target(1), chosen));

  blockId = crypto.randomUUID();
  block = { ...block, id: blockId, ...chosen };
  act(() => result.current(target(2), { src: "videos/2", videoId: 2 }));
  expect(block).toMatchObject(chosen);
});

it("keeps an earlier upload's video once the admin chooses it again", () => {
  const { result } = openEditor();
  const earlier = { src: "videos/1", videoId: 1 };
  const later = target(2);
  act(() => result.current(target(1), earlier));
  forgetLanded(later);
  act(() => result.current(later, { src: "videos/2", videoId: 2 }));
  expect(block).toMatchObject(earlier);
});

it("ends with the later upload once per-user content is turned off", () => {
  const { result } = openEditor();
  block = { ...block, manualPerUser: true };
  const forUser = target(1, "7");
  const forDefault = target(2);
  block = { ...block, manualPerUser: false };
  act(() => result.current(forUser, { src: "videos/1", videoId: 1 }));
  const later = { src: "videos/2", videoId: 2 };
  act(() => result.current(forDefault, later));
  expect(block).toMatchObject(later);
});

it("keeps the default's video when a user's upload lands there instead", () => {
  const { result } = openEditor();
  const established = { src: "videos/1", videoId: 1 };
  act(() => result.current(target(performance.now()), established));
  const forUser = {
    ...target(performance.now(), "7"),
    src: "videos/2",
    videoId: 2,
  };
  act(() => result.current(forUser, { src: "videos/3", videoId: 3 }));
  expect(block).toMatchObject(established);
});

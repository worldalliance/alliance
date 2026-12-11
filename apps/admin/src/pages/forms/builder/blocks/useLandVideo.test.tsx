import type { VideoBlock } from "@alliance/common/forms/display-blocks";
import { act, renderHook } from "@testing-library/react";
import { ToastProvider } from "../../../../ui/ToastProvider";
import { useLandVideo, type VideoTarget } from "./useLandVideo";

let block: VideoBlock;
beforeEach(() => {
  block = { type: "display", kind: "video", id: "block-1", src: "" };
});

const openEditor = () =>
  renderHook(
    () =>
      useLandVideo({
        activeUserId: null,
        targetLabel: (userId) => (userId ? `User ${userId}` : "everyone"),
        updateFor: (userId, update) => {
          block = { ...block, ...update(block) };
          return { userId };
        },
      }),
    { wrapper: ToastProvider },
  );

const target = (at: number): VideoTarget => ({
  userId: null,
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

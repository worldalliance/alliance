import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, jest } from "bun:test";
import type { ReactNode } from "react";
import {
  FlowVideoAutoplay,
  PageVideoAutoplay,
  useVideoAutoplay,
  VideoVisibility,
} from "./useVideoAutoplay";
import { VideoLoadState } from "./useVideoSource";

type Wrapper = (props: { children: ReactNode }) => ReactNode;
type Props = { state: VideoLoadState; visibility: VideoVisibility };

const { Away, Partial, Mostly } = VideoVisibility;
const { Loading, Ready, Failed } = VideoLoadState;

let stored: Map<string, string>;
const storage = {
  getItem: async (key: string) => stored.get(key) ?? null,
  setItem: async (key: string, value: string) => void stored.set(key, value),
};

async function mountVideo({
  videoKey,
  wrapper = PageVideoAutoplay,
  reduceMotion = false,
  allowed = true,
  ...initial
}: {
  videoKey: string;
  wrapper?: Wrapper;
  reduceMotion?: boolean;
  allowed?: boolean;
} & { [K in keyof Props]?: Props[K] }) {
  let props: Props = { state: Ready, visibility: Mostly, ...initial };
  const play = jest.fn(async () => allowed);
  const pause = jest.fn();
  const hook = renderHook(
    (current: Props) =>
      useVideoAutoplay({
        videoKey,
        ...current,
        reduceMotion,
        storage,
        play,
        pause,
      }),
    { wrapper, initialProps: props },
  );
  await act(async () => {});
  const on = (event: "onPlay" | "onPause" | "onEnded") =>
    act(async () => hook.result.current[event]());
  return {
    play,
    pause,
    on,
    unmount: hook.unmount,
    update: async (next: { [K in keyof Props]?: Props[K] }) => {
      props = { ...props, ...next };
      hook.rerender(props);
      await act(async () => {});
    },
  };
}

describe("useVideoAutoplay", () => {
  beforeEach(() => {
    stored = new Map();
  });

  it("plays once the video has loaded and is mostly on screen", async () => {
    const video = await mountVideo({
      videoKey: "1",
      state: Loading,
      visibility: Partial,
    });
    await video.update({ state: Ready });
    expect(video.play).not.toHaveBeenCalled();
    await video.update({ visibility: Mostly });
    expect(video.play).toHaveBeenCalledTimes(1);
    expect(await video.on("onPlay")).toBe(true);
  });

  it("never starts by itself outside an autoplay area or with reduce motion", async () => {
    const manual = await mountVideo({
      videoKey: "1",
      wrapper: ({ children }) => children,
    });
    const reduced = await mountVideo({ videoKey: "2", reduceMotion: true });
    expect(manual.play).not.toHaveBeenCalled();
    expect(reduced.play).not.toHaveBeenCalled();
    expect(await manual.on("onPlay")).toBe(false);
  });

  it("autoplays once per device", async () => {
    const first = await mountVideo({ videoKey: "1" });
    await first.on("onPlay");
    await first.on("onEnded");
    expect(first.play).toHaveBeenCalledTimes(1);
    first.unmount();

    const again = await mountVideo({ videoKey: "1" });
    expect(again.play).not.toHaveBeenCalled();
  });

  it("starts a video shown twice on the page only once", async () => {
    const first = await mountVideo({ videoKey: "1" });
    const copy = await mountVideo({ videoKey: "1" });
    await first.on("onPlay");
    await first.on("onEnded");
    expect(copy.play).not.toHaveBeenCalled();
  });

  it("keeps a refused video's turn for the next visit without retrying", async () => {
    const refused = await mountVideo({ videoKey: "1", allowed: false });
    await refused.update({ visibility: Away });
    await refused.update({ visibility: Mostly });
    expect(refused.play).toHaveBeenCalledTimes(1);
    refused.unmount();

    const again = await mountVideo({ videoKey: "1" });
    expect(again.play).toHaveBeenCalledTimes(1);
  });

  it("pauses off screen and picks up on return", async () => {
    const video = await mountVideo({ videoKey: "1" });
    await video.on("onPlay");
    await video.update({ visibility: Partial });
    expect(video.pause).not.toHaveBeenCalled();
    await video.update({ visibility: Away });
    expect(video.pause).toHaveBeenCalledTimes(1);
    await video.on("onPause");
    await video.update({ visibility: Mostly });
    expect(video.play).toHaveBeenCalledTimes(2);
    expect(await video.on("onPlay")).toBe(true);
  });

  it("stays paused on return when the member paused it", async () => {
    const video = await mountVideo({ videoKey: "1" });
    await video.on("onPlay");
    await video.on("onPause");
    await video.update({ visibility: Away });
    await video.update({ visibility: Mostly });
    expect(video.play).toHaveBeenCalledTimes(1);
  });

  it("leaves a video the member started playing off screen", async () => {
    const video = await mountVideo({ videoKey: "1", visibility: Partial });
    expect(await video.on("onPlay")).toBe(false);
    await video.update({ visibility: Away });
    expect(video.pause).not.toHaveBeenCalled();
  });

  it("gives the second video its turn once the first ends, not when it pauses", async () => {
    const first = await mountVideo({ videoKey: "1" });
    const second = await mountVideo({ videoKey: "2" });
    await first.on("onPlay");
    await first.on("onPause");
    expect(second.play).not.toHaveBeenCalled();
    await first.on("onEnded");
    expect(second.play).toHaveBeenCalledTimes(1);
  });

  it("gives the second video its turn when the first fails", async () => {
    const first = await mountVideo({ videoKey: "1" });
    const second = await mountVideo({ videoKey: "2" });
    await first.on("onPlay");
    await first.update({ state: Failed });
    expect(second.play).toHaveBeenCalledTimes(1);
  });

  it("pauses a playing video when another is played", async () => {
    const first = await mountVideo({ videoKey: "1" });
    const second = await mountVideo({ videoKey: "2" });
    await first.on("onPlay");
    await second.on("onPlay");
    expect(first.pause).toHaveBeenCalledTimes(1);
    expect(second.pause).not.toHaveBeenCalled();
  });

  it("keeps the page's videos quiet under an open task flow", async () => {
    const page = await mountVideo({ videoKey: "1" });
    await page.on("onPlay");
    const flow = await mountVideo({
      videoKey: "2",
      wrapper: FlowVideoAutoplay,
    });
    expect(page.pause).toHaveBeenCalledTimes(1);
    expect(flow.play).toHaveBeenCalledTimes(1);

    const under = await mountVideo({ videoKey: "3" });
    await flow.on("onEnded");
    expect(under.play).not.toHaveBeenCalled();
    flow.unmount();
    await act(async () => {});
    expect(under.play).toHaveBeenCalledTimes(1);
    expect(page.play).toHaveBeenCalledTimes(1);
  });
});

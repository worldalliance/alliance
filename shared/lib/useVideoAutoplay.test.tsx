import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, jest } from "bun:test";
import type { ReactNode } from "react";
import {
  FlowVideoAutoplay,
  PageVideoAutoplay,
  useVideoAutoplay,
} from "./useVideoAutoplay";

type Wrapper = (props: { children: ReactNode }) => ReactNode;

let stored: Map<string, string>;
const storage = {
  getItem: async (key: string) => stored.get(key) ?? null,
  setItem: async (key: string, value: string) => void stored.set(key, value),
};

async function mountVideo({
  videoKey,
  wrapper = PageVideoAutoplay,
  visible: initiallyVisible = true,
  reduceMotion = false,
}: {
  videoKey: string;
  wrapper?: Wrapper;
  visible?: boolean;
  reduceMotion?: boolean;
}) {
  const plays: boolean[] = [];
  const pause = jest.fn();
  const hook = renderHook(
    ({ visible }: { visible: boolean }) =>
      useVideoAutoplay({
        videoKey,
        ready: true,
        visible,
        reduceMotion,
        storage,
        play: ({ automatic }) => void plays.push(automatic),
        pause,
      }),
    { wrapper, initialProps: { visible: initiallyVisible } },
  );
  await act(async () => {});
  return { ...hook, plays, pause };
}

const pass = (seconds: number) =>
  act(() => void jest.advanceTimersByTime(seconds * 1000));

describe("useVideoAutoplay", () => {
  beforeEach(() => {
    stored = new Map();
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("counts 3, 2, 1 and then plays", async () => {
    const video = await mountVideo({ videoKey: "1" });
    expect(video.result.current.secondsLeft).toBe(3);
    pass(1);
    expect(video.result.current.secondsLeft).toBe(2);
    pass(1);
    expect(video.result.current.secondsLeft).toBe(1);
    expect(video.plays).toEqual([]);
    pass(1);
    expect(video.result.current.secondsLeft).toBeNull();
    expect(video.plays).toEqual([true]);
  });

  it("never starts by itself outside an autoplay area or with reduce motion", async () => {
    const manual = await mountVideo({
      videoKey: "1",
      wrapper: ({ children }) => children,
    });
    const reduced = await mountVideo({ videoKey: "2", reduceMotion: true });
    pass(10);
    expect(manual.plays).toEqual([]);
    expect(reduced.plays).toEqual([]);
  });

  it("stops when scrolled away and starts over on return", async () => {
    const video = await mountVideo({ videoKey: "1" });
    pass(2);
    video.rerender({ visible: false });
    pass(10);
    expect(video.plays).toEqual([]);

    video.rerender({ visible: true });
    expect(video.result.current.secondsLeft).toBe(3);
  });

  it("does not count down again after it started or was cancelled", async () => {
    const started = await mountVideo({ videoKey: "1" });
    pass(3);
    started.unmount();
    const cancelled = await mountVideo({ videoKey: "2" });
    act(() => cancelled.result.current.cancel());
    expect(cancelled.result.current.secondsLeft).toBeNull();
    cancelled.unmount();

    for (const videoKey of ["1", "2"]) {
      const again = await mountVideo({ videoKey });
      expect(again.result.current.secondsLeft).toBeNull();
      again.unmount();
    }
  });

  it("gives the second video its turn once the first ends", async () => {
    const first = await mountVideo({ videoKey: "1" });
    const second = await mountVideo({ videoKey: "2" });
    expect(second.result.current.secondsLeft).toBeNull();

    pass(3);
    act(() => first.result.current.onPlay());
    act(() => first.result.current.onPause());
    expect(second.result.current.secondsLeft).toBeNull();

    act(() => first.result.current.onEnded());
    expect(second.result.current.secondsLeft).toBe(3);
  });

  it("pauses a playing video when another is played", async () => {
    const first = await mountVideo({ videoKey: "1" });
    const second = await mountVideo({ videoKey: "2" });
    act(() => first.result.current.onPlay());
    act(() => second.result.current.onPlay());
    expect(first.pause).toHaveBeenCalledTimes(1);
    expect(second.pause).not.toHaveBeenCalled();
  });

  it("keeps the page's videos quiet under an open task flow", async () => {
    const counting = await mountVideo({ videoKey: "1" });
    const flow = await mountVideo({
      videoKey: "2",
      wrapper: FlowVideoAutoplay,
    });
    expect(counting.result.current.secondsLeft).toBeNull();
    expect(flow.result.current.secondsLeft).toBe(3);

    flow.unmount();
    expect(counting.result.current.secondsLeft).toBe(3);
    act(() => counting.result.current.onPlay());
    await mountVideo({ videoKey: "3", wrapper: FlowVideoAutoplay });
    expect(counting.pause).toHaveBeenCalledTimes(1);
  });
});

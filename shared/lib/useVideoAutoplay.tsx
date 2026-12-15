import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { FlowPositionStorage } from "../forms/useFlowPosition";
import { VideoLoadState } from "./useVideoSource";
import { videoFloor, VideoLayer } from "./videoFloor";

/** How much of a video must be on screen before it starts by itself. */
export const AUTOPLAY_VISIBLE_RATIO = 0.6;

export enum VideoVisibility {
  /** Scrolled fully out of view, or on a screen the member has left. */
  Away = "away",
  /** Partly in view, or in a tab or app that is in the background. */
  Partial = "partial",
  Mostly = "mostly",
}

const VideoLayerContext = createContext(VideoLayer.Manual);

/** Lets the videos inside start by themselves. */
export function PageVideoAutoplay({ children }: { children: ReactNode }) {
  return (
    <VideoLayerContext.Provider value={VideoLayer.Page}>
      {children}
    </VideoLayerContext.Provider>
  );
}

/** As `PageVideoAutoplay`, for an open task flow, holding back the page's videos under it. */
export function FlowVideoAutoplay({ children }: { children: ReactNode }) {
  useEffect(() => videoFloor.cover(), []);
  return (
    <VideoLayerContext.Provider value={VideoLayer.Flow}>
      {children}
    </VideoLayerContext.Provider>
  );
}

const storageKey = (videoKey: string) => `video-autoplay-done:${videoKey}`;

type UseVideoAutoplayParams = {
  videoKey: string;
  state: VideoLoadState;
  visibility: VideoVisibility;
  reduceMotion: boolean;
  /** Must be referentially stable. */
  storage: Pick<FlowPositionStorage, "getItem" | "setItem">;
  /** Resolves to false when the platform refuses to play without a tap. */
  play: () => Promise<boolean>;
  pause: () => void;
};

/**
 * Plays a video once per device, as soon as it has loaded, is on screen and no
 * other video has the floor. One that started by itself pauses when it leaves
 * the screen and picks up on return. Report the player's events through
 * `onPlay`, `onPause` and `onEnded`.
 */
export function useVideoAutoplay({
  videoKey,
  state,
  visibility,
  reduceMotion,
  storage,
  play,
  pause,
}: UseVideoAutoplayParams) {
  const layer = useContext(VideoLayerContext);
  const [id] = useState(() => Symbol("video"));
  const { holder, covers } = useSyncExternalStore(
    videoFloor.subscribe,
    videoFloor.get,
    videoFloor.get,
  );
  const holds = holder?.id === id;
  const playing = holds && holder.playing;

  const playRef = useRef(play);
  playRef.current = play;
  const pauseRef = useRef(pause);
  pauseRef.current = pause;

  /** Asked to play by `useVideoAutoplay`, with `onPlay` yet to follow. */
  const starting = useRef(false);
  const startedItself = useRef(false);
  const resumesOnReturn = useRef(false);
  /** Played or was refused since mounting, so a failed save can't loop it. */
  const settled = useRef(false);

  const stop = useCallback(() => {
    starting.current = false;
    pauseRef.current();
  }, []);
  const take = useCallback(
    (isPlaying: boolean) =>
      videoFloor.take({ id, layer, playing: isPlaying, pause: stop }),
    [id, layer, stop],
  );

  const canStart =
    layer !== VideoLayer.Manual &&
    !reduceMotion &&
    state === VideoLoadState.Ready &&
    visibility === VideoVisibility.Mostly &&
    !(layer === VideoLayer.Page && covers > 0) &&
    holder === null;

  useEffect(() => {
    if (!canStart) return;
    let stale = false;
    const start = async () => {
      if (!resumesOnReturn.current) {
        if (settled.current) return;
        if ((await storage.getItem(storageKey(videoKey))) !== null) return;
      }
      // Another video may have taken the floor in this commit or during the read.
      if (stale || videoFloor.get().holder !== null) return;
      starting.current = true;
      take(false);
      if (await playRef.current()) return;
      starting.current = false;
      settled.current = true;
      videoFloor.release(id);
    };
    start().catch((e) => console.error("Failed to autoplay video", e));
    return () => {
      stale = true;
    };
  }, [canStart, id, storage, take, videoKey]);

  // A video paused on screen keeps the floor, so the next one doesn't start up
  // beside it.
  useEffect(() => {
    if (!holds || visibility !== VideoVisibility.Away) return;
    if (playing && !startedItself.current) return;
    resumesOnReturn.current = playing || starting.current;
    stop();
    videoFloor.release(id);
  }, [holds, playing, visibility, id, stop]);

  useEffect(() => {
    if (state !== VideoLoadState.Failed) return;
    starting.current = false;
    videoFloor.release(id);
  }, [state, id]);

  useEffect(
    () => () => {
      videoFloor.release(id);
      starting.current = false;
      resumesOnReturn.current = false;
      settled.current = false;
    },
    [id, videoKey],
  );

  /** Returns whether the video started by itself. */
  const onPlay = useCallback((): boolean => {
    const { holder: current } = videoFloor.get();
    if (current?.id === id && current.playing) return startedItself.current;

    startedItself.current = starting.current;
    starting.current = false;
    resumesOnReturn.current = false;
    settled.current = true;
    take(true);
    if (layer !== VideoLayer.Manual) {
      storage
        .setItem(storageKey(videoKey), "1")
        .catch((e) => console.error("Failed to save video autoplay state", e));
    }
    return startedItself.current;
  }, [id, layer, storage, take, videoKey]);
  const onPause = useCallback(() => videoFloor.paused(id), [id]);
  const onEnded = useCallback(() => videoFloor.release(id), [id]);

  return { onPlay, onPause, onEnded };
}

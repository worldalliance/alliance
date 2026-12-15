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
import { videoFloor, VideoLayer } from "./videoFloor";

export const AUTOPLAY_COUNTDOWN_S = 3;
/** How much of a video must be on screen before it counts down. */
export const AUTOPLAY_VISIBLE_RATIO = 0.6;

export const autoplayLabels = {
  announcement: `Video plays with sound in ${AUTOPLAY_COUNTDOWN_S} seconds`,
  playNow: "Play now",
  cancel: "Cancel",
  unmute: "Tap for sound",
};

const VideoLayerContext = createContext(VideoLayer.Manual);

/** Lets the videos inside start by themselves after a countdown. */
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
  ready: boolean;
  /** Mostly on screen, in a page the member is looking at. */
  visible: boolean;
  reduceMotion: boolean;
  /** Must be referentially stable. */
  storage: Pick<FlowPositionStorage, "getItem" | "setItem">;
  /** `automatic` when the countdown ran out rather than the member pressing play. */
  play: (start: { automatic: boolean }) => void;
  pause: () => void;
};

/**
 * Counts down to playing a video once per device, when it is on screen and no
 * other video has the floor. Report the player's events through `onPlay`,
 * `onPause` and `onEnded`.
 */
export function useVideoAutoplay({
  videoKey,
  ready,
  visible,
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

  const [done, setDone] = useState<{ key: string; value: boolean } | null>(
    null,
  );
  const pending = done?.key === videoKey && !done.value;
  const playRef = useRef(play);
  playRef.current = play;
  const pauseRef = useRef(pause);
  pauseRef.current = pause;
  const automatic = layer !== VideoLayer.Manual && !reduceMotion;

  useEffect(() => {
    if (!automatic) return;
    let cancelled = false;
    storage
      .getItem(storageKey(videoKey))
      .then((stored) => {
        if (cancelled) return;
        setDone((current) =>
          current?.key === videoKey
            ? current
            : { key: videoKey, value: stored !== null },
        );
      })
      .catch((e) => console.error("Failed to read video autoplay state", e));
    return () => {
      cancelled = true;
    };
  }, [automatic, storage, videoKey]);

  const finish = useCallback(() => {
    setDone({ key: videoKey, value: true });
    if (layer === VideoLayer.Manual) return;
    storage
      .setItem(storageKey(videoKey), "1")
      .catch((e) => console.error("Failed to save video autoplay state", e));
  }, [layer, storage, videoKey]);

  const take = useCallback(
    (isPlaying: boolean) =>
      videoFloor.take({
        id,
        layer,
        playing: isPlaying,
        pause: () => pauseRef.current(),
      }),
    [id, layer],
  );

  const covered = layer === VideoLayer.Page && covers > 0;
  const wantsCountdown =
    automatic &&
    ready &&
    visible &&
    !covered &&
    pending &&
    !playing &&
    (holder === null || holds);

  useEffect(() => {
    // Siblings run this in the same commit, so the first one has it by now.
    if (wantsCountdown && videoFloor.get().holder === null) take(false);
  }, [wantsCountdown, take]);

  // A paused or cancelled video keeps the floor while on screen, so the next
  // one doesn't start up beside it.
  useEffect(() => {
    if (holds && !playing && !visible) videoFloor.release(id);
  }, [holds, playing, visible, id]);

  useEffect(() => () => videoFloor.release(id), [id]);

  const counting = wantsCountdown && holds;
  const [secondsLeft, setSecondsLeft] = useState(AUTOPLAY_COUNTDOWN_S);
  const start = useCallback(
    (automatic: boolean) => {
      finish();
      playRef.current({ automatic });
    },
    [finish],
  );

  useEffect(() => {
    if (!counting) return;
    let left = AUTOPLAY_COUNTDOWN_S;
    setSecondsLeft(left);
    const timer = setInterval(() => {
      left -= 1;
      if (left > 0) {
        setSecondsLeft(left);
        return;
      }
      clearInterval(timer);
      start(true);
    }, 1000);
    return () => clearInterval(timer);
  }, [counting, start]);

  const onPlay = useCallback(() => {
    finish();
    take(true);
  }, [finish, take]);
  const onPause = useCallback(() => videoFloor.paused(id), [id]);
  const onEnded = useCallback(() => videoFloor.release(id), [id]);

  return {
    secondsLeft: counting ? secondsLeft : null,
    /** Whether `visible` is read, so a caller that polls for it can stop. */
    watchesVisibility: automatic && ((ready && pending) || holds),
    playNow: () => start(false),
    cancel: finish,
    onPlay,
    onPause,
    onEnded,
  };
}

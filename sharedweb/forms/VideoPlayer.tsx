import { R } from "@alliance/common/result";
import { useVideoAnalytics } from "@alliance/shared/lib/useVideoAnalytics";
import { useVideoAutoplay } from "@alliance/shared/lib/useVideoAutoplay";
import {
  SHOWS_SPINNER,
  useVideoSource,
  VIDEO_LOAD_FAILED_MESSAGE,
  VIDEO_RETRY_LABEL,
  VideoLoadState,
} from "@alliance/shared/lib/useVideoSource";
import { milliseconds } from "date-fns";
import Hls from "hls.js";
import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { getApiUrl } from "../lib/config";
import { localDeviceStorage } from "../lib/localDeviceStorage";
import { prefersReducedMotion } from "../lib/reducedMotion";
import { useMostlyOnScreen } from "../lib/useMostlyOnScreen";
import { versionedUrl, versionedXhrSetup } from "../lib/versionedUrl";
import { AutoplayCountdown, UnmuteButton } from "./VideoAutoplayOverlay";

type VideoPlayerProps = {
  src: string;
  videoId?: number;
  caption?: string;
  /** Changes when the video's files do, where the reader expects the new ones at once. */
  version?: string;
};

export default function VideoPlayer({
  src,
  videoId,
  caption,
  version,
}: VideoPlayerProps) {
  // The element is in state, not a ref, so the attach effect re-runs against
  // whichever element is mounted, and `key={attempt}` mounts a fresh one per retry.
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const { manifestUrl, state, attempt, onReady, onError, retry } =
    useVideoSource({
      src,
      videoId,
      apiUrl: getApiUrl(),
    });
  const { trackPlay, trackComplete, trackTimeUpdate } = useVideoAnalytics({
    src,
    videoId,
    enabled: manifestUrl !== null,
  });

  const startedAutomatically = useRef(false);
  const [silenced, setSilenced] = useState(false);
  const autoplay = useVideoAutoplay({
    videoKey: String(videoId ?? src),
    ready: state === VideoLoadState.Ready,
    visible: useMostlyOnScreen(video),
    reduceMotion: prefersReducedMotion(),
    storage: localDeviceStorage,
    play: ({ automatic }) => {
      if (!video) return;
      startedAutomatically.current = automatic;
      void playWithSoundIfAllowed(video).then(setSilenced);
    },
    pause: () => video?.pause(),
  });
  const {
    onPlay: onAutoplayPlay,
    onPause,
    onEnded: onAutoplayEnded,
  } = autoplay;

  useEffect(() => {
    if (!video) return;

    const onPlay = () => {
      trackPlay({ automatic: startedAutomatically.current });
      onAutoplayPlay();
    };
    const onEnded = () => {
      trackComplete();
      onAutoplayEnded();
    };
    const onVolumeChange = () => {
      if (!video.muted) setSilenced(false);
    };
    const onTimeUpdate = () =>
      trackTimeUpdate({
        currentTime: video.currentTime,
        duration: video.duration,
      });

    video.addEventListener("play", onPlay);
    video.addEventListener("ended", onEnded);
    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("pause", onPause);
    video.addEventListener("volumechange", onVolumeChange);
    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("volumechange", onVolumeChange);
    };
  }, [
    video,
    trackPlay,
    trackComplete,
    trackTimeUpdate,
    onAutoplayPlay,
    onPause,
    onAutoplayEnded,
  ]);

  const restartWithSound = () => {
    if (!video) return;
    video.currentTime = 0;
    video.muted = false;
    video.focus({ preventScroll: true });
    void R.fromPromise(video.play());
  };

  useEffect(() => {
    if (!video || !manifestUrl) return;

    video.addEventListener("loadeddata", onReady);
    video.addEventListener("error", onError);

    const detachSource = Hls.isSupported()
      ? attachHls({ video, manifestUrl, version, onFatalError: onError })
      : attachNative({ video, manifestUrl, version, onFatalError: onError });

    return () => {
      video.removeEventListener("loadeddata", onReady);
      video.removeEventListener("error", onError);
      detachSource();
    };
  }, [video, manifestUrl, version, onReady, onError]);

  if (state === VideoLoadState.Failed) {
    return (
      <figure className="mx-auto max-w-full text-center">
        <div
          role="alert"
          className="flex items-center justify-center gap-2 h-48 bg-red-50 rounded"
        >
          <p className="text-sm text-red-600">{VIDEO_LOAD_FAILED_MESSAGE}</p>
          {manifestUrl && (
            <button
              type="button"
              onClick={retry}
              aria-label={VIDEO_RETRY_LABEL}
              title={VIDEO_RETRY_LABEL}
              className="rounded p-1 text-red-600 hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
        </div>
        {caption && (
          <figcaption className="mt-2 text-sm text-gray-600">
            {caption}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <figure className="mx-auto max-w-full text-center">
      <div className="relative mx-auto min-h-48">
        <video
          key={attempt}
          ref={setVideo}
          controls
          className="mx-auto max-h-120 w-auto rounded"
        />
        {autoplay.secondsLeft !== null && (
          <AutoplayCountdown
            secondsLeft={autoplay.secondsLeft}
            onPlayNow={autoplay.playNow}
            onCancel={autoplay.cancel}
            returnFocusTo={video}
          />
        )}
        {silenced && <UnmuteButton onClick={restartWithSound} />}
        {SHOWS_SPINNER[state] && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-gray-100/80 rounded">
            <div className="text-center">
              <div className="animate-spin h-8 w-8 border-2 border-green border-t-transparent rounded-full mx-auto mb-2" />
              <p className="text-sm text-gray-600">{"Loading video..."}</p>
            </div>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2 text-sm text-gray-600">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * Browsers refuse sound before the member has interacted with the site, so this
 * falls back to playing muted. Resolves to whether it did.
 */
async function playWithSoundIfAllowed(
  video: HTMLVideoElement,
): Promise<boolean> {
  const audible = await R.fromPromise(video.play());
  if (audible.ok || audible.error.name !== "NotAllowedError") return false;

  video.muted = true;
  const muted = await R.fromPromise(video.play());
  if (!muted.ok) video.muted = false;
  return muted.ok;
}

type AttachSourceParams = {
  video: HTMLVideoElement;
  manifestUrl: string;
  version: string | undefined;
  onFatalError: () => void;
};

const attachHls = ({
  video,
  manifestUrl,
  version,
  onFatalError,
}: AttachSourceParams) => {
  const hls = new Hls({
    ...(version !== undefined && { xhrSetup: versionedXhrSetup(version) }),
    fragLoadPolicy: {
      default: {
        maxTimeToFirstByteMs: milliseconds({ seconds: 10 }),
        maxLoadTimeMs: milliseconds({ seconds: 10 }),
        timeoutRetry: {
          maxNumRetry: 3,
          retryDelayMs: milliseconds({ seconds: 1 }),
          maxRetryDelayMs: milliseconds({ seconds: 1 }),
        },
        errorRetry: {
          maxNumRetry: 3,
          retryDelayMs: milliseconds({ seconds: 1 }),
          maxRetryDelayMs: milliseconds({ seconds: 1 }),
        },
      },
    },
  });

  hls.on(Hls.Events.ERROR, (_event, data) => {
    if (data.fatal) onFatalError();
  });
  hls.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, () => {
    if (hls.subtitleTracks.length > 0) {
      hls.subtitleDisplay = false;
    }
  });

  hls.loadSource(manifestUrl);
  hls.attachMedia(video);

  return () => hls.destroy();
};

const attachNative = ({
  video,
  manifestUrl,
  version,
  onFatalError,
}: AttachSourceParams) => {
  if (!video.canPlayType("application/vnd.apple.mpegurl")) {
    onFatalError();
    return () => {};
  }

  video.src =
    version === undefined ? manifestUrl : versionedUrl(manifestUrl, version);

  return () => {
    video.removeAttribute("src");
    video.load();
  };
};

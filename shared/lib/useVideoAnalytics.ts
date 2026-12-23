import { AnalyticsEvent } from "@alliance/common/analytics";
import { useCallback, useEffect, useRef } from "react";
import { captureEvent } from "./analytics";
import { useDrawnCopy } from "./drawnCopy";

const PROGRESS_INTERVAL_S = 5;
const COMPLETE_WITHIN_S = 3;

type UseVideoAnalyticsParams = {
  src: string;
  videoId?: number;
  enabled: boolean;
};

export const useVideoAnalytics = ({
  src,
  videoId,
  enabled,
}: UseVideoAnalyticsParams) => {
  const lastTrackedTimeRef = useRef(0);
  const hasTrackedPlayRef = useRef(false);
  const hasTrackedCompleteRef = useRef(false);

  useEffect(() => {
    lastTrackedTimeRef.current = 0;
    hasTrackedPlayRef.current = false;
    hasTrackedCompleteRef.current = false;
  }, [src, videoId]);

  const drawnCopy = useDrawnCopy() !== null;
  const tracks = enabled && !drawnCopy;
  useEffect(() => {
    if (!tracks) return;

    captureEvent(AnalyticsEvent.VideoSeen, { videoId });
  }, [tracks, videoId]);

  const trackPlay = useCallback(() => {
    if (drawnCopy || hasTrackedPlayRef.current) return;

    hasTrackedPlayRef.current = true;
    captureEvent(AnalyticsEvent.VideoStarted, { videoId, src });
  }, [drawnCopy, videoId, src]);

  const trackComplete = useCallback(() => {
    if (drawnCopy || hasTrackedCompleteRef.current) return;

    hasTrackedCompleteRef.current = true;
    captureEvent(AnalyticsEvent.VideoFullyWatched, { videoId, src });
  }, [drawnCopy, videoId, src]);

  const trackTimeUpdate = useCallback(
    ({ currentTime, duration }: { currentTime: number; duration: number }) => {
      if (drawnCopy || !Number.isFinite(duration) || duration <= 0) return;

      if (duration - currentTime <= COMPLETE_WITHIN_S) {
        trackComplete();
      }

      if (currentTime > lastTrackedTimeRef.current + PROGRESS_INTERVAL_S) {
        lastTrackedTimeRef.current = currentTime;
        captureEvent(AnalyticsEvent.VideoProgress, {
          videoId,
          src,
          progress: Math.floor(currentTime),
          duration: Math.floor(duration),
        });
      }
    },
    [drawnCopy, videoId, src, trackComplete],
  );

  return { trackPlay, trackComplete, trackTimeUpdate };
};

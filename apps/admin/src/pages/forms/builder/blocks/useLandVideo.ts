import type { VideoBlock } from "@alliance/common/forms/display-blocks";
import { useLayoutEffect, useRef } from "react";
import { useToast } from "../../../../ui/ToastProvider";
import type { BlockWriteLanding } from "./perUserContent";
import type { TargetLabel } from "./useManualTargets";

type VideoChoice = Pick<VideoBlock, "src" | "videoId">;

/** Whose content a video was uploaded for, and the video it then held. */
export type VideoTarget = VideoChoice & {
  userId: string | null;
  /** When it was read off the screen, in `performance.now()` time. */
  at: number;
};

/** When each video an upload put in a block had been asked for, by its src. */
const landedFrom = new Map<string, number>();

type LandVideoParams = {
  activeUserId: string | null;
  targetLabel: TargetLabel;
  updateFor: (
    userId: string | null,
    update: (current: VideoBlock) => Partial<VideoBlock> | null,
  ) => BlockWriteLanding;
};

/**
 * Gives a block the video an upload ended with, unless the admin has chosen
 * another meanwhile, and says so where the screen doesn't show it. A video an
 * earlier upload put there doesn't count as chosen.
 */
export function useLandVideo(params: LandVideoParams) {
  const { success, warning } = useToast();
  // An upload outlives the render that started it.
  const latest = useRef(params);
  const onScreen = useRef(false);
  useLayoutEffect(() => {
    latest.current = params;
  });
  useLayoutEffect(() => {
    onScreen.current = true;
    return () => {
      onScreen.current = false;
    };
  }, []);

  return (target: VideoTarget, video: Required<VideoChoice>) => {
    const { activeUserId, targetLabel, updateFor } = latest.current;
    let changed = false;
    const landing = updateFor(target.userId, (current) => {
      const earlier = landedFrom.get(current.src);
      changed =
        (current.src !== target.src || current.videoId !== target.videoId) &&
        (earlier === undefined || earlier > target.at);
      return changed ? null : video;
    });
    if (landing !== null && !changed) landedFrom.set(video.src, target.at);
    if (landing === null) {
      warning("The block this video was for is gone. The library has it.");
    } else if (changed) {
      warning(
        "Your upload is ready, but this block has another video now. Choose it from the library to use it.",
      );
    } else if (!onScreen.current || landing.userId !== activeUserId) {
      success(`Added the video for ${targetLabel(landing.userId)}.`);
    }
  };
}

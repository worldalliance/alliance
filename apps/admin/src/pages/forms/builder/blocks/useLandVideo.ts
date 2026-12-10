import type { VideoBlock } from "@alliance/common/forms/display-blocks";
import { useLayoutEffect, useRef } from "react";
import { useToast } from "../../../../ui/ToastProvider";
import type { BlockWriteLanding } from "./perUserContent";
import type { TargetLabel } from "./useManualTargets";

type VideoChoice = Pick<VideoBlock, "src" | "videoId">;

/** Whose content a video was uploaded for, and the video it then held. */
export type VideoTarget = VideoChoice & { userId: string | null };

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
 * another meanwhile, and says so where the screen doesn't show it.
 */
export function useLandVideo(params: LandVideoParams) {
  const { success, warning } = useToast();
  // An upload outlives the render that started it.
  const latest = useRef(params);
  useLayoutEffect(() => {
    latest.current = params;
  });

  return (target: VideoTarget, video: Required<VideoChoice>) => {
    const { activeUserId, targetLabel, updateFor } = latest.current;
    let changed = false;
    const landing = updateFor(target.userId, (current) => {
      changed =
        current.src !== target.src || current.videoId !== target.videoId;
      return changed ? null : video;
    });
    if (landing === null) {
      warning("The block this video was for is gone. The library has it.");
    } else if (changed) {
      warning(
        "Your upload is ready, but this block has another video now. Choose it from the library to use it.",
      );
    } else if (landing.userId !== activeUserId) {
      success(`Added the video for ${targetLabel(landing.userId)}.`);
    }
  };
}

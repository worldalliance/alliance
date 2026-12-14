import type { VideoBlock } from "@alliance/common/forms/display-blocks";
import { useLayoutEffect, useRef } from "react";
import { useToast } from "../../../../ui/ToastProvider";
import { type BlockWriteLanding, landingIn } from "./perUserContent";
import type { TargetLabel } from "./useManualTargets";

type VideoChoice = Pick<VideoBlock, "src" | "videoId">;

/** Whose content a video was uploaded for, and the video it then held. */
export type VideoTarget = VideoChoice & {
  /** The block's id, or one its editor holds for a block without one. */
  blockId: string;
  userId: string | null;
  /** When the upload was asked for, in `performance.now()` time. */
  at: number;
};

/**
 * The video the last upload put in each block's content, by block and user,
 * when that upload was asked for and when it landed.
 */
const landed = new Map<string, { src: string; at: number; landedAt: number }>();
const landedKey = ({
  blockId,
  userId,
}: Pick<VideoTarget, "blockId" | "userId">) =>
  JSON.stringify([blockId, userId]);

/** Makes the block's current video count as chosen by the admin. */
export const forgetLanded = (target: Pick<VideoTarget, "blockId" | "userId">) =>
  landed.delete(landedKey(target));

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
 * earlier upload put there while this one ran doesn't count as chosen.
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
      // Content turned off per user sends the write to the default content.
      const owner = landingIn(current, target.userId)?.userId ?? null;
      const earlier = landed.get(landedKey({ ...target, userId: owner }));
      changed =
        (current.src !== target.src || current.videoId !== target.videoId) &&
        !(
          earlier?.src === current.src &&
          earlier.at <= target.at &&
          earlier.landedAt > target.at
        );
      return changed ? null : video;
    });
    if (landing && !changed)
      landed.set(landedKey({ ...target, userId: landing.userId }), {
        src: video.src,
        at: target.at,
        landedAt: performance.now(),
      });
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

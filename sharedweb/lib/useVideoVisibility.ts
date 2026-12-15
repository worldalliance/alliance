import {
  AUTOPLAY_VISIBLE_RATIO,
  VideoVisibility,
} from "@alliance/shared/lib/useVideoAutoplay";
import { useEffect, useState } from "react";

export function useVideoVisibility(
  video: HTMLVideoElement | null,
): VideoVisibility {
  const [inView, setInView] = useState(VideoVisibility.Partial);
  const [foreground, setForeground] = useState(false);

  useEffect(() => {
    if (!video) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const latest = entries.at(-1);
        if (!latest) return;
        if (latest.intersectionRatio >= AUTOPLAY_VISIBLE_RATIO) {
          setInView(VideoVisibility.Mostly);
        } else if (
          latest.isIntersecting ||
          document.pictureInPictureElement === video
        ) {
          setInView(VideoVisibility.Partial);
        } else {
          setInView(VideoVisibility.Away);
        }
      },
      { threshold: [0, AUTOPLAY_VISIBLE_RATIO] },
    );
    observer.observe(video);
    return () => {
      observer.disconnect();
      setInView(VideoVisibility.Partial);
    };
  }, [video]);

  useEffect(() => {
    const update = () => setForeground(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  return inView === VideoVisibility.Mostly && !foreground
    ? VideoVisibility.Partial
    : inView;
}

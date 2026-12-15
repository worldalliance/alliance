import { AUTOPLAY_VISIBLE_RATIO } from "@alliance/shared/lib/useVideoAutoplay";
import { useEffect, useState } from "react";

/** Whether most of the element is in the viewport of a tab in the foreground. */
export function useMostlyOnScreen(element: Element | null): boolean {
  const [onScreen, setOnScreen] = useState(false);
  const [foreground, setForeground] = useState(false);

  useEffect(() => {
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const latest = entries.at(-1);
        if (latest) {
          setOnScreen(latest.intersectionRatio >= AUTOPLAY_VISIBLE_RATIO);
        }
      },
      { threshold: AUTOPLAY_VISIBLE_RATIO },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      setOnScreen(false);
    };
  }, [element]);

  useEffect(() => {
    const update = () => setForeground(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  return onScreen && foreground;
}

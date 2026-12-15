import {
  AUTOPLAY_VISIBLE_RATIO,
  VideoVisibility,
} from "@alliance/shared/lib/useVideoAutoplay";
import { useIsFocused } from "expo-router";
import { useEffect, useState, type RefObject } from "react";
import { AppState, useWindowDimensions, type View } from "react-native";

const CHECK_EVERY_MS = 250;

/**
 * Read while `watching`. React Native has no stable IntersectionObserver, so
 * this measures on a timer.
 */
export function useVideoVisibility({
  ref,
  watching,
}: {
  ref: RefObject<View | null>;
  watching: boolean;
}): VideoVisibility {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const focused = useIsFocused();
  const [inView, setInView] = useState(VideoVisibility.Partial);

  useEffect(() => {
    if (!watching || !focused) return;
    let stopped = false;
    const check = () => {
      if (AppState.currentState !== "active") {
        setInView(VideoVisibility.Partial);
        return;
      }
      ref.current?.measureInWindow((x, y, width, height) => {
        if (stopped) return;
        const shownWidth = Math.min(x + width, screenWidth) - Math.max(x, 0);
        const shownHeight = Math.min(y + height, screenHeight) - Math.max(y, 0);
        const shown = Math.max(shownWidth, 0) * Math.max(shownHeight, 0);
        if (shown === 0) setInView(VideoVisibility.Away);
        else if (shown >= width * height * AUTOPLAY_VISIBLE_RATIO) {
          setInView(VideoVisibility.Mostly);
        } else setInView(VideoVisibility.Partial);
      });
    };
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
      setInView(VideoVisibility.Partial);
    };
  }, [ref, watching, focused, screenWidth, screenHeight]);

  return focused ? inView : VideoVisibility.Away;
}

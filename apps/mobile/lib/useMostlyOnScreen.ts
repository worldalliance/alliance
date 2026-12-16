import { AUTOPLAY_VISIBLE_RATIO } from "@alliance/shared/lib/useVideoAutoplay";
import { useEffect, useState, type RefObject } from "react";
import { AppState, useWindowDimensions, type View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const CHECK_EVERY_MS = 250;

/**
 * Whether most of the view, its top edge included, is on screen, read while `watching`. React Native
 * has no stable IntersectionObserver, so this measures on a timer.
 */
export function useMostlyOnScreen({
  ref,
  watching,
}: {
  ref: RefObject<View | null>;
  watching: boolean;
}): boolean {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const { top: safeTop } = useSafeAreaInsets();
  const [onScreen, setOnScreen] = useState(false);

  useEffect(() => {
    if (!watching) return;
    let stopped = false;
    const check = () => {
      if (AppState.currentState !== "active") {
        setOnScreen(false);
        return;
      }
      ref.current?.measureInWindow((x, y, width, height) => {
        if (stopped) return;
        const shownWidth = Math.min(x + width, screenWidth) - Math.max(x, 0);
        const shownHeight = Math.min(y + height, screenHeight) - Math.max(y, 0);
        const shown = Math.max(shownWidth, 0) * Math.max(shownHeight, 0);
        setOnScreen(
          y >= safeTop &&
            shown > 0 &&
            shown >= width * height * AUTOPLAY_VISIBLE_RATIO,
        );
      });
    };
    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
      setOnScreen(false);
    };
  }, [ref, watching, screenWidth, screenHeight, safeTop]);

  return onScreen;
}

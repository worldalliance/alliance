import { createContext, useContext } from "react";
import type { ViewStyle } from "react-native";

/** How far the floating glass tab bar overlaps the bottom of a screen; 0 where the bar sits below screens. */
export const TabBarInsetContext = createContext(0);

/** Bottom padding a `LegendList` or a bottom panel adds to clear the tab bar. */
export function useTabBarInset() {
  return useContext(TabBarInsetContext);
}

type ContentStyle = Omit<
  ViewStyle,
  | "padding"
  | "paddingVertical"
  | "paddingBlock"
  | "paddingBlockEnd"
  | "paddingBottom"
> & { paddingBottom?: number };

/**
 * Spread onto a screen's main scroll view so content scrolls beneath the tab
 * bar and its end stays reachable. The screen's own content style goes in here,
 * never in a `contentContainerStyle` of its own, which would replace the tab
 * bar's padding.
 */
export function useTabBarScrollInsets(
  contentContainerStyle: ContentStyle = {},
) {
  const bottom = useTabBarInset();
  return {
    // Not `contentInset`: iOS drops it when React Native reuses a scroll view
    // that last had the same inset.
    contentContainerStyle: {
      ...contentContainerStyle,
      paddingBottom: (contentContainerStyle.paddingBottom ?? 0) + bottom,
    },
    scrollIndicatorInsets: { bottom },
  };
}

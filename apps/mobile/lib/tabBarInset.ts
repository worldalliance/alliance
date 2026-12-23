import { createContext, useContext, useMemo } from "react";

/** How far the floating glass tab bar overlaps the bottom of a screen; 0 where the bar sits below screens. */
export const TabBarInsetContext = createContext(0);

/** Bottom padding a `LegendList` or a bottom panel adds to clear the tab bar. */
export function useTabBarInset() {
  return useContext(TabBarInsetContext);
}

/**
 * Spread onto a screen's main scroll view so content scrolls beneath the tab
 * bar and its end stays reachable. A screen with its own bottom padding passes
 * it here; one with other content styles merges them with the returned
 * `contentContainerStyle`.
 */
export function useTabBarScrollInsets(contentPaddingBottom = 0) {
  const bottom = useTabBarInset();
  return useMemo(
    () => ({
      // Not `contentInset`: iOS drops it when React Native reuses a scroll view
      // that last had the same inset.
      contentContainerStyle: { paddingBottom: contentPaddingBottom + bottom },
      scrollIndicatorInsets: { bottom },
    }),
    [bottom, contentPaddingBottom],
  );
}

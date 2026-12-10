import { createContext, useContext, useMemo } from "react";

/** How far the floating glass tab bar overlaps the bottom of a screen; 0 where the bar sits below screens. */
export const TabBarInsetContext = createContext(0);

/** Bottom padding a `LegendList` adds so its last item can scroll clear of the tab bar. */
export function useTabBarInset() {
  return useContext(TabBarInsetContext);
}

/** Spread onto a screen's main scroll view so content scrolls beneath the tab bar and its end stays reachable. */
export function useTabBarScrollInsets() {
  const bottom = useTabBarInset();
  return useMemo(
    () => ({
      contentInset: { bottom },
      scrollIndicatorInsets: { bottom },
    }),
    [bottom],
  );
}

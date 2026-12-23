import { renderHook } from "@testing-library/react";
import { expect, it } from "bun:test";
import { createElement, type ReactNode } from "react";
import { TabBarInsetContext, useTabBarScrollInsets } from "./tabBarInset";

const underTabBar = ({ children }: { children: ReactNode }) =>
  createElement(TabBarInsetContext.Provider, { value: 80 }, children);

it("clears the tab bar with content padding on top of the screen's own content style", () => {
  const { result } = renderHook(
    () => useTabBarScrollInsets({ paddingBottom: 40, flexGrow: 1 }),
    {
      wrapper: underTabBar,
    },
  );
  expect(result.current).toEqual({
    contentContainerStyle: { paddingBottom: 120, flexGrow: 1 },
    scrollIndicatorInsets: { bottom: 80 },
  });
});

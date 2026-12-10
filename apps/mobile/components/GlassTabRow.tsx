import { GlassView } from "expo-glass-effect";
import { useState } from "react";
import Animated, { LinearTransition } from "react-native-reanimated";

const CAPSULE_PADDING = 4;
const SELECTION_TRANSITION = LinearTransition.springify()
  .damping(20)
  .stiffness(240)
  .mass(0.8);
const SELECTION_COLOR = "rgba(0, 0, 0, 0.06)";

export default function GlassTabRow({
  activeIndex,
  tabCount,
  children,
}: {
  activeIndex: number;
  tabCount: number;
  children: React.ReactNode;
}) {
  const [tabWidth, setTabWidth] = useState(0);

  return (
    <GlassView
      isInteractive
      // The app has no dark mode, so the bar stays light whatever the system's.
      colorScheme="light"
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        borderRadius: 999,
        padding: CAPSULE_PADDING,
      }}
      onLayout={(event) =>
        setTabWidth(
          (event.nativeEvent.layout.width - 2 * CAPSULE_PADDING) / tabCount,
        )
      }
    >
      {tabWidth > 0 && activeIndex >= 0 && (
        // React owns the position and the transition only animates its
        // changes: a UI-thread offset went stale on a later re-render.
        <Animated.View
          pointerEvents="none"
          layout={SELECTION_TRANSITION}
          style={{
            position: "absolute",
            top: CAPSULE_PADDING,
            bottom: CAPSULE_PADDING,
            left: CAPSULE_PADDING + activeIndex * tabWidth,
            width: tabWidth,
            borderRadius: 999,
            backgroundColor: SELECTION_COLOR,
          }}
        />
      )}
      {children}
    </GlassView>
  );
}

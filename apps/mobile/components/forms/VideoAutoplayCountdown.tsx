import {
  AUTOPLAY_COUNTDOWN_S,
  autoplayLabels,
} from "@alliance/shared/lib/useVideoAutoplay";
import { milliseconds } from "date-fns";
import { useEffect } from "react";
import { AccessibilityInfo, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import Text, { FontWeight } from "../system/Text";

const RING_SIZE = 36;
const RING_RADIUS = 16;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
// Brings the 39 pt buttons up to a 48 pt touch target.
const BUTTON_HIT_SLOP = { top: 5, bottom: 5 };
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export default function VideoAutoplayCountdown({
  secondsLeft,
  onPlayNow,
  onCancel,
}: {
  secondsLeft: number;
  onPlayNow: () => void;
  onCancel: () => void;
}) {
  const elapsed = useSharedValue(0);
  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(autoplayLabels.announcement);
    elapsed.value = withTiming(1, {
      duration: milliseconds({ seconds: AUTOPLAY_COUNTDOWN_S }),
      easing: Easing.linear,
    });
  }, [elapsed]);
  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_LENGTH * elapsed.value,
  }));

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 top-2 items-center"
    >
      <View className="max-w-full flex-row flex-wrap items-center justify-center gap-2 rounded-lg bg-black/80 p-1.5">
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="items-center justify-center"
          style={{ width: RING_SIZE, height: RING_SIZE }}
        >
          <Svg
            width={RING_SIZE}
            height={RING_SIZE}
            style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}
          >
            <AnimatedCircle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke="white"
              strokeWidth={3}
              strokeDasharray={RING_LENGTH}
              animatedProps={ringProps}
            />
          </Svg>
          <Text
            className="text-base text-white"
            weight={FontWeight.Semibold}
            maxFontSizeMultiplier={1.3}
          >
            {secondsLeft}
          </Text>
        </View>
        <View className="flex-row gap-x-2">
          <TouchableOpacity
            onPress={onPlayNow}
            accessibilityRole="button"
            hitSlop={BUTTON_HIT_SLOP}
            className="justify-center rounded bg-white px-6"
            style={{ minHeight: 39 }}
          >
            <Text className="text-black" weight={FontWeight.Semibold}>
              {autoplayLabels.playNow}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onCancel}
            accessibilityRole="button"
            hitSlop={BUTTON_HIT_SLOP}
            className="justify-center rounded border border-white px-6"
            style={{ minHeight: 39 }}
          >
            <Text className="text-white" weight={FontWeight.Semibold}>
              {autoplayLabels.cancel}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

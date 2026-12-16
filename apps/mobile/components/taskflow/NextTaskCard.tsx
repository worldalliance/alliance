import { flowMotion } from "@alliance/shared/forms/flowStyle";
import { taskFlow } from "@alliance/shared/lib/copy";
import { getNextEvent } from "@alliance/shared/lib/largeActionCard";
import {
  describeNextTask,
  END_CARD_NAME,
  type NextTask,
  nextTaskName,
} from "@alliance/shared/lib/useNextTask";
import { useOnceHint } from "@alliance/shared/lib/useOnceHint";
import { cn } from "@alliance/shared/styles/util";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";
import { ArrowRight } from "lucide-react-native";
import { type ReactNode, useEffect, useRef } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { colors } from "../../lib/style/colors";
import CheckIcon from "../system/CheckIcon";
import Text, { FontFamily, FontWeight } from "../system/Text";
import TaskTimeInfo from "../TaskTimeInfo";
import { animateTo } from "./flowMotion";

/** How far up, in finger travel, a drag must go before letting go opens the task. */
const DRAG_OPENS_PX = 110;
/** An upward flick this fast opens the task from a shorter drag. */
const FLICK_OPENS_PX_PER_S = 700;
const FLICK_MIN_PX = 16;

const SWIPE_HINT_KEY = "next-task-swipe-hint";
const BOB_PX = 6;
const BOB_EASING = Easing.inOut(Easing.ease);

/** Follows the finger at `ratio` at first, then ever more stiffly, never passing `limit`. */
const rubberBand = (distance: number, ratio: number, limit: number) => {
  "worklet";
  return (1 - 1 / ((Math.abs(distance) * ratio) / limit + 1)) * limit;
};

const opensOnRelease = (travel: number, velocity: number) => {
  "worklet";
  return (
    travel <= -DRAG_OPENS_PX ||
    (travel <= -FLICK_MIN_PX && velocity <= -FLICK_OPENS_PX_PER_S)
  );
};

const tick = () => void impactAsync(ImpactFeedbackStyle.Light);

const FACE_STYLE = {
  borderTopLeftRadius: 16,
  borderTopRightRadius: 16,
  boxShadow: "0 -6px 20px rgba(0, 0, 0, 0.08)",
};

function TaskTitle({
  className,
  children,
}: {
  className?: string;
  children: string;
}) {
  return (
    <Text
      family={FontFamily.Serif}
      weight={FontWeight.Semibold}
      className={cn("text-base text-zinc-900", className)}
    >
      {children}
    </Text>
  );
}

function CardFace({ next }: { next: NextTask | null }) {
  return (
    <>
      <View className="mx-auto mb-2.5 h-1 w-9 rounded-full bg-zinc-300" />
      {next ? (
        <>
          <View className="mb-1 flex-row items-start gap-x-3">
            {next.action.project ? (
              <Text className="flex-1 text-sm text-green">
                {next.action.project.name}
              </Text>
            ) : (
              <TaskTitle className="flex-1">{next.action.name}</TaskTitle>
            )}
            <ArrowRight size={20} color={colors.green} />
          </View>
          {next.action.project ? (
            <TaskTitle>{next.action.name}</TaskTitle>
          ) : null}
          <TaskTimeInfo
            action={next.action}
            nextEvent={getNextEvent(next.action)}
            filled
            className="mt-3 flex-row flex-wrap gap-2"
          />
        </>
      ) : (
        <View className="flex-row items-center gap-x-2">
          <CheckIcon size={20} />
          <Text className="flex-1 text-base text-zinc-900">
            {taskFlow.allTasksCompleted}
          </Text>
          <Text className="text-sm text-green">{taskFlow.exit}</Text>
          <ArrowRight size={20} color={colors.green} />
        </View>
      )}
    </>
  );
}

/**
 * The member's next task, peeking up from the bottom of the completion
 * screen, with the page it opens, `below`, hanging below it. It follows a
 * drag, rubber-banding up and a little down, and springs back unless the drag
 * goes far enough or flicks up. A tap, or a drag that opens it, slides both up
 * until that page fills the screen where it will show, the card itself
 * leaving over the top, then calls `onOpen`. Given `sweep`, the drag moves
 * that instead, the screen the card sits on, which leaves over the top
 * uncovering what lies beneath; with no `next` task it says all are
 * completed. Its parent spans the screen from its top.
 */
export default function NextTaskCard({
  next,
  below,
  belowReady,
  sweep,
  bottomInset,
  onOpen,
}: {
  next: NextTask | null;
  below: ReactNode;
  /** Whether what the swipe uncovers has drawn; the card stays hidden until it has, so no swipe uncovers a blank page. */
  belowReady: boolean;
  /** The offset of the screen the card sits on, which the drag moves in place of the card. */
  sweep?: SharedValue<number>;
  bottomInset: number;
  onOpen: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const hint = useOnceHint({
    key: SWIPE_HINT_KEY,
    storage: AsyncStorage,
    enabled: belowReady,
  });
  const showsHint = hint.showing;
  const opening = useRef(false);
  const ownLift = useSharedValue(0);
  const lift = sweep ?? ownLift;
  const sweeps = sweep !== undefined;
  const bob = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const armed = useSharedValue(false);
  const cardTop = useSharedValue(0);
  const cardHeight = useSharedValue(0);

  useEffect(() => {
    if (!showsHint || reduceMotion) return;
    bob.value = withRepeat(
      withSequence(
        withTiming(-BOB_PX, { duration: 480, easing: BOB_EASING }),
        withTiming(0, { duration: 480, easing: BOB_EASING }),
        withTiming(0, { duration: 1440 }),
      ),
      -1,
    );
    return () => {
      cancelAnimation(bob);
      bob.value = 0;
    };
  }, [showsHint, reduceMotion, bob]);

  const open = async () => {
    if (opening.current) return;
    opening.current = true;
    hint.used();
    if (reduceMotion) {
      onOpen();
      return;
    }
    await animateTo({
      value: lift,
      to: sweeps ? -height : -(cardTop.value + cardHeight.value),
      motion: flowMotion.rise,
    });
    onOpen();
  };

  const settle = (velocity: number) => {
    "worklet";
    lift.value = withSpring(0, { duration: 450, dampingRatio: 0.7, velocity });
  };

  const pan = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .onBegin(() => {
      cancelAnimation(lift);
      cancelAnimation(bob);
      bob.value = withTiming(0, { duration: 120 });
      dragStart.value = lift.value;
      armed.value = false;
    })
    .onUpdate((event) => {
      const travel = event.translationY;
      lift.value =
        dragStart.value +
        (travel < 0
          ? -rubberBand(travel, 0.8, 500)
          : // A swept screen has nothing above it to show.
            sweeps
            ? 0
            : rubberBand(travel, 0.55, 120));
      const nowArmed = travel <= -DRAG_OPENS_PX;
      if (nowArmed !== armed.value) {
        armed.value = nowArmed;
        scheduleOnRN(tick);
      }
    })
    .onEnd((event) => {
      if (opensOnRelease(event.translationY, event.velocityY)) {
        scheduleOnRN(open);
      } else {
        settle(event.velocityY);
      }
    })
    .onFinalize((_event, success) => {
      // A touch that caught the card mid-spring and never became a drag.
      if (!success) settle(0);
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (sweeps ? 0 : lift.value) + bob.value }],
  }));
  const hintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(lift.value, [-24, 0], [0, 1], "clamp"),
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[cardStyle, !belowReady && { opacity: 0 }]}
        pointerEvents={belowReady ? "auto" : "none"}
        accessibilityElementsHidden={!belowReady}
        importantForAccessibility={belowReady ? "auto" : "no-hide-descendants"}
        onLayout={(event) => {
          cardTop.value = event.nativeEvent.layout.y;
          cardHeight.value = event.nativeEvent.layout.height;
        }}
      >
        {showsHint ? (
          <Animated.View
            pointerEvents="none"
            className="absolute inset-x-0 bottom-full items-center pb-2"
            style={hintStyle}
          >
            <Text className="text-sm text-green">{taskFlow.swipeUp}</Text>
          </Animated.View>
        ) : null}
        {next ? (
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="flex-row justify-between px-4 pb-1.5"
            style={hintStyle}
          >
            <Text className="text-xs text-zinc-500">{taskFlow.nextTask}</Text>
            {next.optionalLeft > 0 ? (
              <Text className="text-xs text-zinc-500">
                {taskFlow.tasksLeft(next.optionalLeft)}
              </Text>
            ) : null}
          </Animated.View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          // In the label, since VoiceOver skips hints when they are turned off.
          accessibilityLabel={
            next
              ? `${nextTaskName(next)}. ${describeNextTask(next)}`
              : END_CARD_NAME
          }
          className="bg-white px-4 pt-2.5"
          style={[FACE_STYLE, { paddingBottom: bottomInset + 16 }]}
          onPress={() => void open()}
        >
          <CardFace next={next} />
        </Pressable>
        <View
          pointerEvents="none"
          className="absolute inset-x-0 top-full"
          style={{ height }}
        >
          {below}
        </View>
        {showsHint ? (
          // Fills in under the bob, so the card grows rather than lifts.
          <Animated.View
            pointerEvents="none"
            className="absolute inset-x-0 top-full bg-white"
            style={[{ height: BOB_PX * 2 }, hintStyle]}
          />
        ) : null}
      </Animated.View>
    </GestureDetector>
  );
}

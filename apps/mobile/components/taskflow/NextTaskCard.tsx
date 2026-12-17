import { flowMotion } from "@alliance/shared/forms/flowStyle";
import { taskFlow } from "@alliance/shared/lib/copy";
import { getNextEvent } from "@alliance/shared/lib/largeActionCard";
import {
  describedNextTaskName,
  END_CARD_NAME,
  type NextTask,
  optionalTasksLeft,
} from "@alliance/shared/lib/useNextTask";
import { type OnceHint } from "@alliance/shared/lib/useOnceHint";
import { cn } from "@alliance/shared/styles/util";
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
import { DRAG_OPENS_PX, opensOnRelease } from "./cardRelease";
import { animateTo } from "./flowMotion";

const BOB_PX = 6;
const BOB_EASING = Easing.inOut(Easing.ease);

const bobbing = () => {
  "worklet";
  return withSequence(
    // From wherever the last bob was cut off.
    withTiming(0, { duration: 120 }),
    withRepeat(
      withSequence(
        withTiming(-BOB_PX, { duration: 480, easing: BOB_EASING }),
        withTiming(0, { duration: 480, easing: BOB_EASING }),
        withTiming(0, { duration: 1440 }),
      ),
      -1,
    ),
  );
};

/** Follows the finger at `ratio` at first, then ever more stiffly, never passing `limit`. */
const rubberBand = (distance: number, ratio: number, limit: number) => {
  "worklet";
  return (1 - 1 / ((Math.abs(distance) * ratio) / limit + 1)) * limit;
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
  drawn,
  hint,
  sweep,
  bottomInset,
  onOpen,
}: {
  next: NextTask | null;
  below: ReactNode;
  /** Whether what the swipe uncovers has drawn; the card stays hidden until it has, so no swipe uncovers a blank page. */
  drawn: boolean;
  hint: OnceHint;
  /** The offset of the screen the card sits on, which the drag moves in place of the card. */
  sweep?: SharedValue<number>;
  bottomInset: number;
  onOpen: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const bobs = hint.showing && !reduceMotion;
  const opening = useRef(false);
  const opened = useRef(false);
  const unmounted = useRef(false);
  const ownLift = useSharedValue(0);
  const lift = sweep ?? ownLift;
  const sweeps = sweep !== undefined;
  const bob = useSharedValue(0);
  const dragStart = useSharedValue(0);
  const armed = useSharedValue(false);
  /** Set once the card is on its way out, when a touch no longer moves it. */
  const leaving = useSharedValue(false);
  const cardTop = useSharedValue(0);
  const cardHeight = useSharedValue(0);

  useEffect(() => {
    if (!bobs) return;
    bob.value = bobbing();
    return () => {
      cancelAnimation(bob);
      bob.value = 0;
    };
  }, [bobs, bob]);

  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      // A card replaced mid-drag leaves the screen it was carrying behind. One
      // that opened is going with its screen, which must not jump back first.
      if (opened.current) return;
      cancelAnimation(lift);
      lift.value = 0;
    };
  }, [lift]);

  const open = async () => {
    // A release reaches here from the UI thread, by when the card may be gone.
    if (opening.current || unmounted.current) return;
    opening.current = true;
    leaving.value = true;
    hint.used();
    if (reduceMotion) {
      opened.current = true;
      onOpen();
      return;
    }
    await animateTo({
      value: lift,
      to: sweeps ? -height : -(cardTop.value + cardHeight.value),
      motion: flowMotion.rise,
    });
    if (unmounted.current) return;
    opened.current = true;
    onOpen();
  };

  const settle = (velocity: number) => {
    "worklet";
    lift.value = withSpring(0, { duration: 450, dampingRatio: 0.7, velocity });
    if (bobs) bob.value = bobbing();
  };

  const pan = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .onBegin(() => {
      if (leaving.value) return;
      cancelAnimation(lift);
      cancelAnimation(bob);
      bob.value = withTiming(0, { duration: 120 });
      dragStart.value = lift.value;
      armed.value = false;
    })
    .onUpdate((event) => {
      if (leaving.value) return;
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
    // Runs for a touch that never became a drag too, which may have caught the card mid-spring.
    .onFinalize((event, released) => {
      if (leaving.value) return;
      const { translationY: travel, velocityY: velocity } = event;
      if (drawn && opensOnRelease({ released, travel, velocity })) {
        leaving.value = true;
        scheduleOnRN(open);
      } else {
        settle(released ? velocity : 0);
      }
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
        style={[cardStyle, !drawn && { opacity: 0 }]}
        pointerEvents={drawn ? "auto" : "none"}
        accessibilityElementsHidden={!drawn}
        importantForAccessibility={drawn ? "auto" : "no-hide-descendants"}
        onLayout={(event) => {
          cardTop.value = event.nativeEvent.layout.y;
          cardHeight.value = event.nativeEvent.layout.height;
        }}
      >
        {hint.showing ? (
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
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
            {optionalTasksLeft(next) ? (
              <Text className="text-xs text-zinc-500">
                {optionalTasksLeft(next)}
              </Text>
            ) : null}
          </Animated.View>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            next ? describedNextTaskName(next) : END_CARD_NAME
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
        {hint.showing ? (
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

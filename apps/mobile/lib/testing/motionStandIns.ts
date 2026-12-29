import { mock } from "bun:test";
import { createElement, type ReactNode, useState } from "react";

type PanEvent = { translationY: number; velocityY: number };
type PanCallbacks = {
  onBegin?: () => void;
  onUpdate?: (event: PanEvent) => void;
  onFinalize?: (event: PanEvent, released: boolean) => void;
};

/**
 * What the animation and gesture stand-ins did. Animations land at once; a
 * completion callback runs on the next microtask, and work scheduled onto
 * the JS thread waits in `queued` until a test runs it.
 */
export const motion = {
  reduceMotion: false,
  /** How many repeating animations have started. */
  repeats: 0,
  queued: [] as (() => void)[],
  /** The callbacks of the pan gesture last rendered. */
  pan: {} as PanCallbacks,
  reset() {
    this.reduceMotion = false;
    this.repeats = 0;
    this.queued = [];
    this.pan = {};
  },
  runQueued() {
    const queued = this.queued;
    this.queued = [];
    for (const run of queued) run();
  },
};

const makeMutable = <T>(value: T) => ({ value });

type Style = Record<string, unknown> | false | null | undefined;
const flatten = (style: Style | Style[]): Record<string, unknown> =>
  Array.isArray(style)
    ? Object.assign({}, ...style.map(flatten))
    : style
      ? style
      : {};

const AnimatedView = ({
  children,
  className,
  style,
  pointerEvents,
  accessibilityElementsHidden,
}: {
  children?: ReactNode;
  className?: string;
  style?: Style | Style[];
  pointerEvents?: string;
  accessibilityElementsHidden?: boolean;
}) =>
  createElement(
    "div",
    {
      className,
      "aria-hidden": accessibilityElementsHidden,
      "data-pointer-events": pointerEvents,
      style: { opacity: flatten(style).opacity },
    },
    children ?? null,
  );

const pan = () => {
  const callbacks: PanCallbacks = {};
  const gesture = {
    callbacks,
    activeOffsetY: () => gesture,
    onBegin: (run: PanCallbacks["onBegin"]) => {
      callbacks.onBegin = run;
      return gesture;
    },
    onUpdate: (run: PanCallbacks["onUpdate"]) => {
      callbacks.onUpdate = run;
      return gesture;
    },
    onFinalize: (run: PanCallbacks["onFinalize"]) => {
      callbacks.onFinalize = run;
      return gesture;
    },
  };
  return gesture;
};

const identity = (x: number) => x;

/* eslint-disable no-restricted-properties */
mock.module("react-native-reanimated", () => ({
  default: { View: AnimatedView },
  makeMutable,
  useSharedValue: <T>(value: T) => useState(() => makeMutable(value))[0],
  useAnimatedStyle: <T>(style: () => T) => style(),
  useReducedMotion: () => motion.reduceMotion,
  cancelAnimation: () => {},
  interpolate: () => 1,
  Easing: { inOut: () => identity, ease: identity, bezier: () => identity },
  withTiming: <T>(
    to: T,
    _config?: unknown,
    done?: (ended: boolean) => void,
  ) => {
    if (done) queueMicrotask(() => done(true));
    return to;
  },
  withSpring: <T>(to: T) => to,
  withSequence: <T>(...steps: T[]) => steps[steps.length - 1],
  withRepeat: <T>(step: T) => {
    motion.repeats += 1;
    return step;
  },
}));
mock.module("react-native-worklets", () => ({
  scheduleOnRN: <A extends unknown[]>(run: (...args: A) => void, ...args: A) =>
    void motion.queued.push(() => run(...args)),
}));
mock.module("react-native-gesture-handler", () => ({
  Gesture: { Pan: pan },
  GestureDetector: ({
    gesture,
    children,
  }: {
    gesture: { callbacks: PanCallbacks };
    children: ReactNode;
  }) => {
    motion.pan = gesture.callbacks;
    return children;
  },
}));
mock.module("expo-haptics", () => ({
  impactAsync: async () => {},
  ImpactFeedbackStyle: { Light: "light" },
}));
mock.module("react-native-svg", () => ({
  default: () => null,
  Circle: () => null,
  Path: () => null,
}));
/* eslint-enable no-restricted-properties */

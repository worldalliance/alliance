import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import {
  SWIPE_HINT_KEY,
  useIntroHint,
} from "@alliance/shared/lib/useIntroHint";
import {
  leadsHome,
  type NoNextTask,
  type OfferedTask,
} from "@alliance/shared/lib/useNextTask";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { type ReactNode, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import NextTaskCard from "./NextTaskCard";
import TaskFlowPreview from "./TaskFlowPreview";
import TasksHomePreview from "./TasksHomePreview";

/**
 * A completion screen, `children`, with the card at its foot that `next` asks
 * for. The card brings the next task up over it, or, with no task left,
 * carries it away over the member's tasks page, drawn beneath. One tree
 * whichever it is, so the screen stays mounted as its card arrives or changes.
 * Spans the whole screen.
 */
export default function CompletionSurface({
  next,
  actionId,
  complete = true,
  onGoHome,
  children,
}: {
  next: OfferedTask | NoNextTask;
  /** The task this screen completes. */
  actionId: number;
  /** Whether `children` is on its completion screen; the swipe hint ends when it leaves it. */
  complete?: boolean;
  /** Takes the member to their tasks page from the card shown when none are left. */
  onGoHome: () => void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const sweep = useSharedValue(0);
  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sweep.value }],
  }));
  // Whether the page the card leads to has drawn. Each page takes back its own report as it goes.
  const [drawn, setDrawn] = useState(false);
  // Here rather than in the card, so a card that replaces another keeps it.
  const hint = useIntroHint({
    key: SWIPE_HINT_KEY,
    storage: AsyncStorage,
    enabled: drawn,
  });
  const { used: endHint } = hint;
  useEffect(() => (complete ? endHint : undefined), [complete, endHint]);
  const offered = typeof next === "object" ? next : null;
  const sweeps = leadsHome(next);
  return (
    <View className="flex-1">
      {sweeps ? (
        <View style={StyleSheet.absoluteFill}>
          <TasksHomePreview
            copy={DrawnCopy.First}
            completedActionId={actionId}
            onDrawn={setDrawn}
          />
        </View>
      ) : null}
      <Animated.View
        className="flex-1 bg-white"
        style={[
          sweeps && { boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)" },
          sweepStyle,
        ]}
      >
        {children}
        {offered || sweeps ? (
          <NextTaskCard
            key={offered?.action.id}
            next={offered}
            below={
              offered ? (
                <TaskFlowPreview
                  copy={DrawnCopy.First}
                  actionId={offered.action.id}
                  onDrawn={setDrawn}
                />
              ) : null
            }
            drawn={drawn}
            hint={hint}
            sweep={sweeps ? sweep : undefined}
            bottomInset={insets.bottom}
            onOpen={offered ? offered.onOpen : onGoHome}
          />
        ) : null}
      </Animated.View>
    </View>
  );
}

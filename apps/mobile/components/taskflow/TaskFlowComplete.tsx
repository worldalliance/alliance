import { type FormSchema } from "@alliance/common/forms/form-schema";
import {
  type FormResponseOutputDto,
  type UserDto,
} from "@alliance/shared/client";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { completionSubtitle } from "@alliance/shared/lib/completionSubtitle";
import { taskFlow } from "@alliance/shared/lib/copy";
import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import {
  leadsHome,
  NoNextTask,
  type OfferedTask,
} from "@alliance/shared/lib/useNextTask";
import { ArrowRight, Share } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { colors } from "../../lib/style/colors";
import ProgressBar from "../system/ProgressBar";
import Text, { FontWeight } from "../system/Text";
import FlowButton from "./FlowButton";
import NextTaskCard from "./NextTaskCard";
import TaskAnswersCard from "./TaskAnswersCard";
import TaskFlowHeader from "./TaskFlowHeader";
import TaskFlowPreview from "./TaskFlowPreview";
import TasksHomePreview from "./TasksHomePreview";

const FADE_HEIGHT = 48;

// Takes the tap, so it doesn't reach the background, which closes the screen.
// It goes on a View: a Text that takes the responder becomes pressable, with
// an iOS press highlight and a link role.
const KEEPS_OPEN = { onStartShouldSetResponder: () => true };

// SVG rather than a native gradient module: adding one invalidates every
// installed dev client's fingerprint.
function BottomFade() {
  return (
    <Svg
      pointerEvents="none"
      style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}
      width="100%"
      height={FADE_HEIGHT}
    >
      <Defs>
        <LinearGradient id="complete-fade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.white} stopOpacity="0" />
          <Stop offset="1" stopColor={colors.white} stopOpacity="1" />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#complete-fade)" />
    </Svg>
  );
}

export default function TaskFlowComplete({
  schema,
  submission,
  user,
  onClose,
  onGoHome,
  onOpenTaskPage,
  onInvite,
  next,
  actionId,
}: {
  schema: FormSchema;
  submission: FormResponseOutputDto | null;
  user?: Omit<UserDto, "email">;
  onClose: () => void;
  /** Takes the member to their tasks page from the card shown when none are left. */
  onGoHome: () => void;
  onOpenTaskPage: () => void;
  onInvite: () => void;
  next: OfferedTask | NoNextTask;
  /** The task this screen completes. */
  actionId: number;
}) {
  const insets = useSafeAreaInsets();
  // With no task left, the drag carries this screen away over the tasks page.
  const sweep = useSharedValue(0);
  const sweepStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sweep.value }],
  }));

  const leadsTo = typeof next === "object" ? next.action.id : next;
  const [drawnBelow, setDrawnBelow] = useState<typeof leadsTo | null>(null);
  const onReady = () => setDrawnBelow(leadsTo);
  const card = (shown: OfferedTask | null) => (
    <NextTaskCard
      key={leadsTo}
      next={shown}
      below={
        shown ? (
          <TaskFlowPreview
            copy={DrawnCopy.First}
            actionId={shown.action.id}
            onReady={onReady}
          />
        ) : null
      }
      belowReady={drawnBelow === leadsTo}
      sweep={shown ? undefined : sweep}
      bottomInset={insets.bottom}
      onOpen={shown ? shown.onOpen : onGoHome}
    />
  );
  // Without a card, the screen closes by its header or a tap.
  const footer = () => {
    if (typeof next === "object") return card(next);
    switch (next) {
      case NoNextTask.NoneLeft:
        return card(null);
      case NoNextTask.Pending:
      case NoNextTask.NotOffered:
        return null;
      default:
        throw new Error(`unknown next task state: ${next satisfies never}`);
    }
  };

  const screen = (
    <Pressable className="flex-1 bg-white" onPress={onClose} accessible={false}>
      <View className="px-4" style={{ paddingTop: insets.top + 8 }}>
        <ProgressBar percentage={100} />
      </View>
      <TaskFlowHeader
        onClose={onClose}
        disabled={false}
        progressSaved={false}
        onWithdraw={null}
        actions={
          <>
            <FlowButton
              kind={FlowButtonKind.Icon}
              onPress={onInvite}
              accessibilityLabel={taskFlow.inviteFriend}
              hitSlop={8}
            >
              <Share size={20} color={colors.text.icon} />
            </FlowButton>
            <FlowButton
              kind={FlowButtonKind.Icon}
              onPress={onOpenTaskPage}
              accessibilityLabel={taskFlow.taskDetails}
              hitSlop={8}
            >
              <ArrowRight size={20} color={colors.text.icon} />
            </FlowButton>
          </>
        }
      />
      <View className="flex-1">
        <ScrollView
          contentContainerStyle={{
            padding: 16,
            paddingTop: 8,
            paddingBottom: FADE_HEIGHT,
          }}
        >
          <View {...KEEPS_OPEN}>
            <Text
              accessibilityRole="header"
              className="text-4xl text-green"
              weight={FontWeight.Semibold}
            >
              {taskFlow.complete}
            </Text>
            <Text className="text-base text-zinc-900 mt-3">
              {completionSubtitle(schema)}
            </Text>
          </View>
          <TaskAnswersCard
            className="mt-6 border border-zinc-200"
            submission={submission}
            user={user}
            {...KEEPS_OPEN}
          />
        </ScrollView>
        <BottomFade />
      </View>
      {footer()}
    </Pressable>
  );
  const sweeps = leadsHome(next);
  // One tree either way, so the screen stays mounted as its card arrives.
  return (
    <View className="flex-1">
      {sweeps ? (
        <View style={StyleSheet.absoluteFill}>
          <TasksHomePreview
            copy={DrawnCopy.First}
            completedActionId={actionId}
            onReady={onReady}
          />
        </View>
      ) : null}
      <Animated.View
        className="flex-1"
        style={[
          sweeps && { boxShadow: "0 8px 24px rgba(0, 0, 0, 0.12)" },
          sweepStyle,
        ]}
      >
        {screen}
      </Animated.View>
    </View>
  );
}

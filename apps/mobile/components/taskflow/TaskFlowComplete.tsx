import { type FormSchema } from "@alliance/common/forms/form-schema";
import {
  type FormResponseOutputDto,
  type UserDto,
} from "@alliance/shared/client";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import type { OutputSharing } from "@alliance/shared/forms/useOutputSharing";
import { completionSubtitle } from "@alliance/shared/lib/completionSubtitle";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  type NoNextTask,
  type OfferedTask,
} from "@alliance/shared/lib/useNextTask";
import { useOutputItems } from "@alliance/shared/useOutputItems";
import { ArrowRight, Share } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { colors } from "../../lib/style/colors";
import { PublicToggleCheckbox } from "../forms/OutputPublicToggle";
import ProgressBar from "../system/ProgressBar";
import Text, { FontWeight } from "../system/Text";
import CompletionSurface from "./CompletionSurface";
import FlowButton from "./FlowButton";
import TaskAnswersCard from "./TaskAnswersCard";
import TaskFlowHeader from "./TaskFlowHeader";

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
  sharing,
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
  /** Null when this screen doesn't ask whether to share. */
  sharing: OutputSharing | null;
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
  const hasOutput =
    useOutputItems({ submission, submitterId: user?.id }).length > 0;
  return (
    <CompletionSurface next={next} actionId={actionId} onGoHome={onGoHome}>
      <Pressable
        className="flex-1 bg-white"
        onPress={onClose}
        accessible={false}
      >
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
            {sharing && hasOutput && (
              <View className="mt-4" {...KEEPS_OPEN}>
                <PublicToggleCheckbox
                  toggle={sharing.toggle}
                  disabled={false}
                  onChange={sharing.setSharePublicly}
                />
                {sharing.error && (
                  <Text
                    className="mt-2 text-sm text-red-800"
                    accessibilityRole="alert"
                  >
                    {sharing.error}
                  </Text>
                )}
              </View>
            )}
          </ScrollView>
          <BottomFade />
        </View>
      </Pressable>
    </CompletionSurface>
  );
}

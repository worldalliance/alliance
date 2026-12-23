import { type FormSchema } from "@alliance/common/forms/form-schema";
import type { ShareCard } from "@alliance/common/forms/share-card";
import {
  type FormResponseOutputDto,
  type UserDto,
} from "@alliance/shared/client";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { completionSubtitle } from "@alliance/shared/lib/completionSubtitle";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  type NoNextTask,
  type OfferedTask,
} from "@alliance/shared/lib/useNextTask";
import { cn } from "@alliance/shared/styles/util";
import { ArrowRight, Share } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { colors } from "../../lib/style/colors";
import ProgressBar from "../system/ProgressBar";
import Text, { FontWeight } from "../system/Text";
import CompletionSurface from "./CompletionSurface";
import FlowButton from "./FlowButton";
import ShareCardPanel from "./ShareCardPanel";
import TaskAnswersCard from "./TaskAnswersCard";
import TaskFlowHeader from "./TaskFlowHeader";

const FADE_HEIGHT = 48;
const SCROLL_TOP = 8;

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
  shareCard,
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
  /** Null for a guest, a staff preview, or a form without one. */
  shareCard: { formId: number; card: ShareCard } | null;
}) {
  const insets = useSafeAreaInsets();
  const [viewport, setViewport] = useState<number>();
  const heading = (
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
  );
  const answers = (className?: string) => (
    <TaskAnswersCard
      className={cn("border border-zinc-200", className)}
      submission={submission}
      user={user}
      {...KEEPS_OPEN}
    />
  );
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
            onLayout={({ nativeEvent }) =>
              setViewport(nativeEvent.layout.height)
            }
            contentContainerStyle={{
              padding: 16,
              paddingTop: SCROLL_TOP,
              paddingBottom: FADE_HEIGHT,
            }}
          >
            {shareCard ? (
              <>
                {/* One screen tall, so the card shrinks to keep its link above the next task. */}
                <View
                  style={{
                    height: viewport && viewport - SCROLL_TOP,
                    paddingBottom: FADE_HEIGHT,
                  }}
                >
                  {heading}
                  <View className="mt-4 flex-1" {...KEEPS_OPEN}>
                    <ShareCardPanel {...shareCard} className="flex-1" />
                  </View>
                </View>
                {answers()}
              </>
            ) : (
              <>
                {heading}
                {answers("mt-6")}
              </>
            )}
          </ScrollView>
          <BottomFade />
        </View>
      </Pressable>
    </CompletionSurface>
  );
}

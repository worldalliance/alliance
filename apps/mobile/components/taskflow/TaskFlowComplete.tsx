import { type FormSchema } from "@alliance/common/forms/form-schema";
import type { ShareCard } from "@alliance/common/forms/share-card";
import {
  type FormResponseOutputDto,
  type UserDto,
} from "@alliance/shared/client";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { completionSubtitle } from "@alliance/shared/lib/completionSubtitle";
import { taskFlow } from "@alliance/shared/lib/copy";
import { cn } from "@alliance/shared/styles/util";
import { ListTodo, UserPlus } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { colors } from "../../lib/style/colors";
import Text, { FontWeight } from "../system/Text";
import FlowButton from "./FlowButton";
import ShareCardPanel from "./ShareCardPanel";
import TaskAnswersCard from "./TaskAnswersCard";

const FADE_HEIGHT = 48;
const CARD_SCROLL_TOP = 24;

// Takes the tap, so it doesn't reach the background, which closes the screen.
// It goes on a View: a Text that takes the responder becomes pressable, with
// an iOS press highlight and a link role.
const KEEPS_OPEN = { onStartShouldSetResponder: () => true };

// SVG rather than a native gradient module: adding one invalidates every
// installed dev client's fingerprint.
function BottomFade({ color }: { color: string }) {
  return (
    <Svg
      pointerEvents="none"
      style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}
      width="100%"
      height={FADE_HEIGHT}
    >
      <Defs>
        <LinearGradient id="complete-fade" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={color} stopOpacity="0" />
          <Stop offset="1" stopColor={color} stopOpacity="1" />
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
  onInvite,
  shareCard,
}: {
  schema: FormSchema;
  submission: FormResponseOutputDto | null;
  user?: Omit<UserDto, "email">;
  onClose: () => void;
  /** Null beside a share card, whose link is an invite. */
  onInvite: (() => void) | null;
  /** Null for a guest, a staff preview, or a form without one. */
  shareCard: { formId: number; card: ShareCard } | null;
}) {
  const insets = useSafeAreaInsets();
  const [viewport, setViewport] = useState<number>();
  // The share card's text isn't legible on green.
  const green = shareCard === null;
  const heading = (
    <View {...KEEPS_OPEN}>
      <Text
        accessibilityRole="header"
        className={cn("text-4xl", green ? "text-white" : "text-green")}
        weight={FontWeight.Semibold}
      >
        {taskFlow.complete}
      </Text>
      <Text
        className={cn("text-base mt-3", green ? "text-white" : "text-zinc-900")}
      >
        {completionSubtitle(schema)}
      </Text>
    </View>
  );

  return (
    <Pressable
      className={cn("flex-1", green ? "bg-green" : "bg-white")}
      style={{ paddingTop: insets.top }}
      onPress={onClose}
      accessible={false}
    >
      <View className="flex-1">
        <ScrollView
          onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout.height)}
          contentContainerStyle={{
            padding: 16,
            paddingTop: shareCard ? CARD_SCROLL_TOP : 48,
            paddingBottom: FADE_HEIGHT,
          }}
        >
          {shareCard ? (
            <>
              {/* One screen tall, so the card shrinks to keep its link above the button. */}
              <View
                style={{
                  height: viewport && viewport - CARD_SCROLL_TOP,
                  paddingBottom: FADE_HEIGHT,
                }}
              >
                {heading}
                <View className="mt-4 flex-1" {...KEEPS_OPEN}>
                  <ShareCardPanel {...shareCard} className="flex-1" />
                </View>
              </View>
              <TaskAnswersCard
                className="border border-zinc-200"
                submission={submission}
                user={user}
                {...KEEPS_OPEN}
              />
            </>
          ) : (
            <>
              {heading}
              <TaskAnswersCard
                className="mt-6"
                submission={submission}
                user={user}
                {...KEEPS_OPEN}
              />
            </>
          )}
        </ScrollView>
        <BottomFade color={green ? colors.green : colors.white} />
      </View>
      <View
        className="px-4 pt-4 gap-y-3"
        style={{ paddingBottom: insets.bottom + 8 }}
      >
        <FlowButton
          kind={green ? FlowButtonKind.Inverse : FlowButtonKind.Secondary}
          onPress={onClose}
          title={taskFlow.viewTasks}
          iconLeft={ListTodo}
        />
        {onInvite ? (
          <FlowButton
            kind={FlowButtonKind.InverseSecondary}
            onPress={onInvite}
            title={taskFlow.inviteFriend}
            iconLeft={UserPlus}
          />
        ) : null}
      </View>
    </Pressable>
  );
}

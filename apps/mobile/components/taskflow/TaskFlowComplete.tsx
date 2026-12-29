import { type FormSchema } from "@alliance/common/forms/form-schema";
import {
  type FormResponseOutputDto,
  type UserDto,
} from "@alliance/shared/client";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import type { OutputSharing } from "@alliance/shared/forms/useOutputSharing";
import { completionSubtitle } from "@alliance/shared/lib/completionSubtitle";
import { taskFlow } from "@alliance/shared/lib/copy";
import { useOutputItems } from "@alliance/shared/useOutputItems";
import { ListTodo, UserPlus } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { colors } from "../../lib/style/colors";
import { PublicToggleCheckbox } from "../forms/OutputPublicToggle";
import Text, { FontWeight } from "../system/Text";
import FlowButton from "./FlowButton";
import TaskAnswersCard from "./TaskAnswersCard";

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
          <Stop offset="0" stopColor={colors.green} stopOpacity="0" />
          <Stop offset="1" stopColor={colors.green} stopOpacity="1" />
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
  onInvite,
}: {
  schema: FormSchema;
  submission: FormResponseOutputDto | null;
  /** Null when this screen doesn't ask whether to share. */
  sharing: OutputSharing | null;
  user?: Omit<UserDto, "email">;
  onClose: () => void;
  onInvite: () => void;
}) {
  const insets = useSafeAreaInsets();
  const hasOutput =
    useOutputItems({ submission, submitterId: user?.id }).length > 0;

  return (
    <Pressable
      className="flex-1 bg-green"
      style={{ paddingTop: insets.top }}
      onPress={onClose}
      accessible={false}
    >
      <View className="flex-1">
        <ScrollView
          contentContainerStyle={{
            padding: 16,
            paddingTop: 48,
            paddingBottom: FADE_HEIGHT,
          }}
        >
          <View {...KEEPS_OPEN}>
            <Text
              accessibilityRole="header"
              className="text-4xl text-white"
              weight={FontWeight.Semibold}
            >
              {taskFlow.complete}
            </Text>
            <Text className="text-base text-white mt-3">
              {completionSubtitle(schema)}
            </Text>
          </View>
          <TaskAnswersCard
            className="mt-6"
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
                onGreen
              />
              {sharing.error && (
                <Text
                  className="mt-2 text-sm text-white"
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
      <View
        className="px-4 pt-4 gap-y-3"
        style={{ paddingBottom: insets.bottom + 8 }}
      >
        <FlowButton
          kind={FlowButtonKind.Inverse}
          onPress={onClose}
          title={taskFlow.viewTasks}
          iconLeft={ListTodo}
        />
        <FlowButton
          kind={FlowButtonKind.InverseSecondary}
          onPress={onInvite}
          title={taskFlow.inviteFriend}
          iconLeft={UserPlus}
        />
      </View>
    </Pressable>
  );
}

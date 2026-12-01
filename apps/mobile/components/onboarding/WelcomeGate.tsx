import { useEffect, useRef } from "react";
import { View } from "react-native";
import { KeyboardEvents } from "react-native-keyboard-controller";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GATE_TITLE } from "../../lib/onboarding/content";
import { useOnboardingScale } from "../../lib/onboarding/scale";
import Text, { FontFamily, FontWeight } from "../system/Text";
import { AccountFields, type AccountFieldsProps } from "./AccountFields";

/** Long enough for a tap on one field to land as focus on the next. */
const FOCUS_SWAP_MS = 120;

/**
 * How far the keyboard covers the screen, ignoring what it does while focus is
 * moving between fields.
 *
 * iOS swaps the keyboard rather than keeping it up when the next field asks for
 * a different one, which the email and password fields do. That reports a hide
 * and then a show, and obeying the hide dips the form and bounces it back. The
 * fields say whether any of them still holds focus, so the tear-down is only
 * believed once none of them does, and the inset only ever rises while one of
 * them does. Between them the handover moves nothing at all.
 */
function useKeyboardInset() {
  const inset = useSharedValue(0);
  const focusedFields = useRef(0);

  useEffect(() => {
    let collapse: ReturnType<typeof setTimeout> | undefined;

    const show = KeyboardEvents.addListener("keyboardWillShow", (event) => {
      clearTimeout(collapse);
      // A swap can report a shorter keyboard than the one it replaced, when the
      // two fields differ over an autofill bar. Holding the taller of the two
      // leaves a little dead space under the form and moves nothing.
      const height =
        focusedFields.current > 0
          ? Math.max(event.height, inset.value)
          : event.height;
      inset.value = withTiming(height, { duration: event.duration });
    });
    const hide = KeyboardEvents.addListener("keyboardWillHide", (event) => {
      clearTimeout(collapse);
      collapse = setTimeout(() => {
        if (focusedFields.current > 0) return;
        inset.value = withTiming(0, { duration: event.duration });
      }, FOCUS_SWAP_MS);
    });

    return () => {
      clearTimeout(collapse);
      show.remove();
      hide.remove();
    };
  }, [inset]);

  return {
    inset,
    onFieldFocus: () => {
      focusedFields.current += 1;
    },
    onFieldBlur: () => {
      focusedFields.current = Math.max(focusedFields.current - 1, 0);
    },
  };
}

export function WelcomeGate({
  mode,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  onSubmit,
  error,
  notice,
  submitting,
  onForgotPassword,
  pendingProvider,
  providerFailure,
  onContinueWithProvider,
  inviteRefusal,
  inviter,
  campaignInvite,
}: Omit<AccountFieldsProps, "onFieldFocus" | "onFieldBlur">) {
  const insets = useSafeAreaInsets();
  const scale = useOnboardingScale();
  const { inset, onFieldFocus, onFieldBlur } = useKeyboardInset();

  const padTop = insets.top + scale.gateTop;
  const padBottom = insets.bottom + 16;
  const contentStyle = useAnimatedStyle(() => ({
    paddingTop: padTop,
    paddingBottom: padBottom + inset.value,
  }));

  return (
    <View className="flex-1 bg-white" testID="vr-onboarding-gate-ready">
      <Animated.View className="flex-1 justify-between" style={contentStyle}>
        <Animated.View
          entering={FadeIn.delay(120).duration(760)}
          className="px-6"
        >
          <Text
            family={FontFamily.Serif}
            weight={FontWeight.Bold}
            className="text-center text-zinc-900"
            style={{ fontSize: scale.gateTitle }}
          >
            {GATE_TITLE}
          </Text>
        </Animated.View>

        <AccountFields
          mode={mode}
          email={email}
          onEmailChange={onEmailChange}
          password={password}
          onPasswordChange={onPasswordChange}
          onSubmit={onSubmit}
          error={error}
          notice={notice}
          submitting={submitting}
          onForgotPassword={onForgotPassword}
          pendingProvider={pendingProvider}
          providerFailure={providerFailure}
          onContinueWithProvider={onContinueWithProvider}
          inviteRefusal={inviteRefusal}
          inviter={inviter}
          campaignInvite={campaignInvite}
          onFieldFocus={onFieldFocus}
          onFieldBlur={onFieldBlur}
        />
      </Animated.View>
    </View>
  );
}

import {
  KORA_REVIEW_PATH,
  koraActionReviewPath,
  KoraWebViewMessage,
} from "@alliance/common/kora";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { ActivityIndicator, Modal, Platform, View } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { z } from "zod";
import { getApiUrl } from "../lib/config";
import { koraWebViewKeeps } from "../lib/koraWebViewNavigation";
import { useBlockResumeRestart } from "../lib/resumeRestarts";
import { colors } from "../lib/style/colors";
import { useKoraWebViewBack } from "../lib/useKoraWebViewBack";
import { useWebHandoffCode } from "../lib/useWebHandoff";
import { KoraWebView, type KoraWebViewHandle } from "./KoraWebView";
import Text from "./system/Text";
import FlowButton from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";

const messageSchema = z.enum(KoraWebViewMessage);

type ReviewProps = {
  actionId: number | null;
  onClose: () => void;
};

/**
 * Kora reviews in a webview sliding up over the app, signed in with a
 * single-use handoff code: an action's own review, or more reviews without one.
 */
export function KoraReviewModal({
  open,
  ...props
}: ReviewProps & { open: boolean }) {
  const back = useRef(props.onClose);
  return (
    <Modal
      visible={open}
      animationType="slide"
      onRequestClose={() => back.current()}
    >
      <KoraReviewScreen {...props} back={back} />
    </Modal>
  );
}

function KoraReviewScreen({
  actionId,
  onClose,
  back,
}: ReviewProps & { back: RefObject<() => void> }) {
  const insets = useSafeAreaInsets();
  const path =
    actionId === null ? KORA_REVIEW_PATH : koraActionReviewPath(actionId);
  const handoff = useWebHandoffCode();
  // Until the page shows its own close button, or if it never loads, the app's is the way out.
  const [pageReady, setPageReady] = useState(false);
  const webView = useRef<KoraWebViewHandle>(null);
  const closer = useKoraWebViewBack({ pageReady, webView, onClose });
  useEffect(() => {
    back.current = closer.back;
  });
  // The review tool's unsaved answers live in the WebView.
  useBlockResumeRestart(true);

  const onMessage = (data: string) => {
    const { success, data: message } = messageSchema.safeParse(data);
    if (!success) return;
    switch (message) {
      case KoraWebViewMessage.Ready:
        setPageReady(true);
        return;
      case KoraWebViewMessage.Gone:
        setPageReady(false);
        return;
      case KoraWebViewMessage.Close:
        closer.pageClosed();
        return;
      case KoraWebViewMessage.CloseHandled:
        closer.pageHandled();
        return;
      default:
        message satisfies never;
    }
  };

  const centered = (children: ReactNode) => (
    <View className="flex-1 items-center justify-center gap-y-4 p-5">
      {children}
    </View>
  );
  const content = () => {
    if (handoff.isPending) {
      return centered(<ActivityIndicator color={colors.green} />);
    }
    if (handoff.isError) {
      return centered(
        <>
          <Text className="text-center text-red-500">
            We couldn’t open your reviews.
          </Text>
          <FlowButton
            kind={FlowButtonKind.Primary}
            title="Try again"
            onPress={() => void handoff.refetch()}
          />
        </>,
      );
    }
    const redeemUrl = `${getApiUrl()}/auth/web-handoff/redeem`;
    return (
      <KoraWebView
        ref={webView}
        uri={`${redeemUrl}?code=${encodeURIComponent(handoff.data)}&next=${encodeURIComponent(path)}`}
        onMessage={onMessage}
        keepsUrl={(url) => koraWebViewKeeps({ url, redeemUrl, path })}
      />
    );
  };
  return (
    <View
      className="flex-1 bg-white"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      {/* iOS's WebView scrolls the focused field above the keyboard itself. */}
      <KeyboardAvoidingView
        behavior="padding"
        enabled={Platform.OS === "android"}
        className="flex-1"
      >
        {pageReady ? null : (
          <TaskFlowHeader
            onClose={onClose}
            disabled={false}
            progressSaved={false}
            onWithdraw={null}
          />
        )}
        {content()}
      </KeyboardAvoidingView>
    </View>
  );
}

import {
  KORA_REVIEW_PATH,
  koraActionReviewPath,
  KoraWebViewMessage,
} from "@alliance/common/kora";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { useState, type ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { z } from "zod";
import { getApiUrl } from "../lib/config";
import { useBlockResumeRestart } from "../lib/resumeRestarts";
import { colors } from "../lib/style/colors";
import { useWebHandoffCode } from "../lib/useWebHandoff";
import { KoraWebView } from "./KoraWebView";
import Text from "./system/Text";
import FlowButton from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";

const messageSchema = z.enum(KoraWebViewMessage);

/**
 * Kora reviews in a webview, signed in with a single-use handoff code: an
 * action's own review, or more reviews without one.
 */
export function KoraReviewScreen({
  actionId,
  onClose,
}: {
  actionId: number | null;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const path =
    actionId === null ? KORA_REVIEW_PATH : koraActionReviewPath(actionId);
  const handoff = useWebHandoffCode();
  // Until the page shows its own close button, or if it never loads, the app's is the way out.
  const [pageReady, setPageReady] = useState(false);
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
        onClose();
        return;
      // The app sends no close request yet, so has no fallback to cancel.
      case KoraWebViewMessage.CloseHandled:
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
    const uri = `${getApiUrl()}/auth/web-handoff/redeem?code=${encodeURIComponent(handoff.data)}&next=${encodeURIComponent(path)}`;
    return <KoraWebView uri={uri} onMessage={onMessage} />;
  };
  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      {pageReady ? null : (
        <TaskFlowHeader
          onClose={onClose}
          disabled={false}
          progressSaved={false}
          onWithdraw={null}
        />
      )}
      {content()}
    </View>
  );
}

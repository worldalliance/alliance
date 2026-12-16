import { koraOpenTaskSchema, KoraWebViewMessage } from "@alliance/common/kora";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { useKoraBuiltInIntro } from "@alliance/shared/lib/useKoraBuiltInIntro";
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
import { useAuth } from "../lib/AuthContext";
import { getApiUrl } from "../lib/config";
import { koraWebViewKeeps } from "../lib/koraWebViewNavigation";
import { useBlockResumeRestart } from "../lib/resumeRestarts";
import { colors } from "../lib/style/colors";
import { useKoraIntroSeen } from "../lib/useKoraIntroSeen";
import { useKoraWebViewBack } from "../lib/useKoraWebViewBack";
import { useWebHandoffCode } from "../lib/useWebHandoff";
import KoraIntroFirstPage from "./KoraIntroFirstPage";
import { KoraWebView, type KoraWebViewHandle } from "./KoraWebView";
import Text from "./system/Text";
import FlowButton from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";

const messageSchema = z.enum(KoraWebViewMessage);

type ReviewProps = {
  /** An action's review page, or that page opened on the member's extra review. */
  path: string;
  /** The action whose own review `path` opens, which shows the intro first; null for an extra review. */
  actionId: number | null;
  onClose: () => void;
  /** Opens another task, the member's next, which the page offers once the review is over. */
  onOpenTask: (actionId: number) => void;
};

/** A Kora review in a webview sliding up over the app, signed in with a single-use handoff code. */
export function KoraReviewModal({
  open,
  opensInPlace,
  ...props
}: ReviewProps & {
  open: boolean;
  /** Fades in over the cover the previous task's next-task card left, rather than sliding up. */
  opensInPlace: boolean;
}) {
  const back = useRef(props.onClose);
  // The page has slid the next task's card up over itself, so the review goes at once, leaving the cover that matches it.
  const [leavingForTask, setLeavingForTask] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setLeavingForTask(false);
  }
  const { onOpenTask } = props;
  const openTask = (actionId: number) => {
    setLeavingForTask(true);
    requestAnimationFrame(() => onOpenTask(actionId));
  };
  return (
    <Modal
      visible={open}
      animationType={leavingForTask ? "none" : opensInPlace ? "fade" : "slide"}
      onRequestClose={() => back.current()}
    >
      <KoraReviewScreen {...props} onOpenTask={openTask} back={back} />
    </Modal>
  );
}

function KoraReviewScreen({
  path,
  actionId,
  onClose,
  onOpenTask,
  back,
}: ReviewProps & { back: RefObject<() => void> }) {
  const insets = useSafeAreaInsets();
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
  const intro = useKoraIntroSeen({ actionId, userId: useAuth().user?.id });
  const builtInIntro = useKoraBuiltInIntro(actionId);
  const { markSeen } = intro;
  useEffect(() => {
    if (pageReady) markSeen();
  }, [pageReady, markSeen]);

  const onMessage = (data: string) => {
    const openTask = koraOpenTaskSchema.safeParse(data);
    if (openTask.success) {
      onOpenTask(openTask.data);
      return;
    }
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
      {/* The page opens on the intro, so the app shows it until the page can. */}
      {!pageReady &&
      intro.seen === false &&
      builtInIntro === true &&
      !handoff.isError ? (
        <View
          className="absolute inset-0 bg-white"
          style={{ paddingTop: insets.top }}
        >
          <KoraIntroFirstPage onClose={onClose} />
        </View>
      ) : null}
    </View>
  );
}

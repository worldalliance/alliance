import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { useKoraBuiltInIntro } from "@alliance/shared/lib/useKoraBuiltInIntro";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../lib/AuthContext";
import { getApiUrl } from "../lib/config";
import { koraWebViewKeeps } from "../lib/koraWebViewNavigation";
import { useBlockResumeRestart } from "../lib/resumeRestarts";
import { colors } from "../lib/style/colors";
import { useKoraIntroSeen } from "../lib/useKoraIntroSeen";
import {
  useKoraReviewMessages,
  type KoraReviewBelow,
} from "../lib/useKoraReviewMessages";
import { useKoraWebViewBack } from "../lib/useKoraWebViewBack";
import { useWebHandoffCode } from "../lib/useWebHandoff";
import KoraIntroFirstPage from "./KoraIntroFirstPage";
import { KoraWebView, type KoraWebViewHandle } from "./KoraWebView";
import Text from "./system/Text";
import FlowButton from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import TaskFlowPreview from "./taskflow/TaskFlowPreview";
import TasksHomePreview from "./taskflow/TasksHomePreview";

type ReviewProps = {
  /** An action's review page, or that page opened on the member's extra review. */
  path: string;
  /** The action whose own review `path` opens, which shows the intro first; null for an extra review. */
  actionId: number | null;
  onClose: () => void;
  /** Opens another task, the member's next, which the page offers once the review is over. */
  onOpenTask: (actionId: number) => void;
  /** Goes to the tasks page, which the review has swept itself away over. */
  onGoHome: () => void;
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
  // The page has moved aside for where its card leads, so the review goes at once, leaving the cover that matches it.
  const [leavingForCover, setLeavingForCover] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setLeavingForCover(false);
  }
  const { onOpenTask, onGoHome } = props;
  const leaveForCover = (then: () => void) => {
    setLeavingForCover(true);
    requestAnimationFrame(then);
  };
  return (
    <Modal
      visible={open}
      animationType={leavingForCover ? "none" : opensInPlace ? "fade" : "slide"}
      onRequestClose={() => back.current()}
    >
      {/* A modal is outside the app's gesture root on Android, and the page drawn beneath may use gestures. */}
      <GestureHandlerRootView className="flex-1">
        <KoraReviewScreen
          {...props}
          onOpenTask={(id) => leaveForCover(() => onOpenTask(id))}
          onGoHome={() => leaveForCover(onGoHome)}
          back={back}
        />
      </GestureHandlerRootView>
    </Modal>
  );
}

function KoraReviewScreen({
  path,
  actionId,
  onClose,
  onOpenTask,
  onGoHome,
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
  const { below, onBelowDrawn, onMessage } = useKoraReviewMessages({
    onPageReady: setPageReady,
    onClosed: closer.pageClosed,
    onCloseHandled: closer.pageHandled,
    onIntroSeen: intro.markSeen,
    onOpenTask,
    onGoHome,
    onBelowReady: (answer) => webView.current?.tellBelowReady(answer),
  });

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
      {below ? (
        <PageBelow
          key={below.message}
          below={below}
          completedActionId={actionId}
          onDrawn={(drawn) => {
            if (drawn) onBelowDrawn(below.message);
          }}
        />
      ) : null}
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

/** Covers the safe areas, which the WebView leaves to the app, so the page shows only where the review uncovers it. */
function PageBelow({
  below,
  completedActionId,
  onDrawn,
}: {
  below: KoraReviewBelow;
  completedActionId: number | null;
  onDrawn: (drawn: boolean) => void;
}) {
  const insets = useSafeAreaInsets();
  if (below.taskId !== null) {
    // Only loads it: the review slides its own copy up, then the cover draws this one again.
    return (
      <View style={[StyleSheet.absoluteFill, { opacity: 0 }]}>
        <TaskFlowPreview
          copy={DrawnCopy.First}
          actionId={below.taskId}
          onDrawn={onDrawn}
        />
      </View>
    );
  }
  return (
    <View style={StyleSheet.absoluteFill}>
      <TasksHomePreview
        copy={DrawnCopy.First}
        completedActionId={completedActionId}
        onDrawn={onDrawn}
      />
      <View
        className="absolute inset-x-0 top-0 bg-white"
        style={{ height: insets.top }}
      />
      <View
        className="absolute inset-x-0 bottom-0 bg-white"
        style={{ height: insets.bottom }}
      />
    </View>
  );
}

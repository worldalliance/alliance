import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { useKoraBuiltInIntro } from "@alliance/shared/lib/useKoraBuiltInIntro";
import {
  leadsHome,
  type NoNextTask,
  type OfferedTask,
} from "@alliance/shared/lib/useNextTask";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { ActivityIndicator, Modal, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../lib/AuthContext";
import { getApiUrl } from "../lib/config";
import { koraReviewMessages } from "../lib/koraReviewMessages";
import { koraWebViewKeeps } from "../lib/koraWebViewNavigation";
import { useBlockResumeRestart } from "../lib/resumeRestarts";
import { colors } from "../lib/style/colors";
import { useKoraIntroSeen } from "../lib/useKoraIntroSeen";
import { useKoraWebViewBack } from "../lib/useKoraWebViewBack";
import { useWebHandoffCode } from "../lib/useWebHandoff";
import KoraIntroFirstPage from "./KoraIntroFirstPage";
import { KoraWebView, type KoraWebViewHandle } from "./KoraWebView";
import Text from "./system/Text";
import CompletionSurface from "./taskflow/CompletionSurface";
import FlowButton from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";

type ReviewProps = {
  /** An action's review page, or that page opened on the member's extra review. */
  path: string;
  actionId: number;
  /** Whether `path` opens the member's extra review, which shows no intro. */
  extra: boolean;
  onClose: () => void;
  /** The member's next task, offered once the review is over. */
  next: OfferedTask | NoNextTask;
  /** Whether the page shows its completion screen, as `onOver` heard. */
  over: boolean;
  onOver: (over: boolean) => void;
  /** Goes to the tasks page, which the review has swept itself away over. */
  onGoHome: () => void;
  /** Leaves the review for the member's invites. */
  onInvite: () => void;
  /** Leaves the review for the task's own page. */
  onOpenTaskPage: () => void;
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
  // The card has brought up where it leads, so the review goes at once, leaving the cover that matches it.
  const [leavingForCover, setLeavingForCover] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setLeavingForCover(false);
  }
  const { next, onGoHome } = props;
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
          next={
            typeof next === "string"
              ? next
              : { ...next, onOpen: () => leaveForCover(next.onOpen) }
          }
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
  extra,
  onClose,
  next,
  over,
  onOver,
  onGoHome,
  onInvite,
  onOpenTaskPage,
  back,
}: ReviewProps & { back: RefObject<() => void> }) {
  const insets = useSafeAreaInsets();
  const handoff = useWebHandoffCode();
  // Until the page shows its own close button, or if it never loads, the app's is the way out.
  const [pageReady, setPageReady] = useState(false);
  const webView = useRef<KoraWebViewHandle>(null);
  const closer = useKoraWebViewBack({ pageReady, webView, onClose });
  const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    back.current = closer.back;
  });
  // The review tool's unsaved answers live in the WebView.
  useBlockResumeRestart(true);
  const intro = useKoraIntroSeen({
    actionId: extra ? null : actionId,
    userId: useAuth().user?.id,
  });
  const builtInIntro = useKoraBuiltInIntro(extra ? null : actionId);
  const onMessage = koraReviewMessages({
    onPageReady: setPageReady,
    onClosed: closer.pageClosed,
    onCloseHandled: closer.pageHandled,
    onIntroSeen: intro.markSeen,
    onOver,
    onInvite,
    onOpenTaskPage,
  });

  const failed = handoff.isError || loadFailed;
  const centered = (children: ReactNode) => (
    <View className="flex-1 items-center justify-center gap-y-4 p-5">
      {children}
    </View>
  );
  const content = () => {
    if (handoff.isPending || handoff.isRefetching) {
      return centered(<ActivityIndicator color={colors.green} />);
    }
    if (failed) {
      return centered(
        <>
          <Text className="text-center text-red-500">
            We couldn’t open your reviews.
          </Text>
          <FlowButton
            kind={FlowButtonKind.Primary}
            title="Try again"
            onPress={() => {
              setLoadFailed(false);
              // A fresh code, as the last may be spent.
              void handoff.refetch();
            }}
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
        onLoadFailed={() => {
          setLoadFailed(true);
          setPageReady(false);
        }}
        keepsUrl={(url) => koraWebViewKeeps({ url, redeemUrl, path })}
      />
    );
  };
  // The card reaches the foot of the screen itself.
  const hasCard = typeof next === "object" || leadsHome(next);
  return (
    <CompletionSurface
      next={next}
      actionId={actionId}
      complete={over}
      onGoHome={onGoHome}
    >
      <View
        className="flex-1 bg-white"
        style={{
          paddingTop: insets.top,
          paddingBottom: hasCard ? 0 : insets.bottom,
        }}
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
        !failed ? (
          <View
            className="absolute inset-0 bg-white"
            style={{ paddingTop: insets.top }}
          >
            <KoraIntroFirstPage onClose={onClose} />
          </View>
        ) : null}
      </View>
    </CompletionSurface>
  );
}

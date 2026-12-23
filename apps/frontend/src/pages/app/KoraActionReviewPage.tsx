import {
  KORA_MORE_PARAM,
  KORA_NEXT_TASK_PARAM,
  KoraWebViewMessage,
} from "@alliance/common/kora";
import { useTaskFlowReturn } from "@alliance/shared/lib/TaskFlowReturnContext";
import {
  NoNextTask,
  offerNext,
  useNextTask,
} from "@alliance/shared/lib/useNextTask";
import { useCallback, useState } from "react";
import {
  href,
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import { z } from "zod";
import KoraActionReview from "../../components/KoraActionReview";
import { KoraWebViewCloseStatus } from "../../components/projects/safer-chatbots-for-children-26/KoraWebViewCloseStatus";
import { useAuth } from "../../lib/AuthContext";
import {
  closeKoraWebViewNow,
  postKoraWebViewMessage,
  useKoraWebViewClose,
  useKoraWebViewKeyboard,
} from "../../lib/koraWebView";

/** A Kora review action's review on a page of its own, which the mobile app shows in a WebView. */
export default function KoraActionReviewPage() {
  const actionId = z.coerce.number().int().parse(useParams().id);
  const [search] = useSearchParams();
  const auth = useAuth();
  const navigate = useNavigate();
  const closeWebView = useKoraWebViewClose(auth.isAuthenticated);
  useKoraWebViewKeyboard();
  const actionPath = href("/actions/:id", { id: String(actionId) });
  const { continueInto, continueHome } = useTaskFlowReturn();
  const [over, setOver] = useState(false);
  const inApp = closeWebView !== null;
  // Older apps show no card, so the page doesn't leave room for one, nor do they follow its header's buttons.
  const offersNext = !inApp || search.has(KORA_NEXT_TASK_PARAM);
  const next = useNextTask({
    finishedActionId: actionId,
    // The app picks the task and draws the card itself.
    loads: auth.isAuthenticated && !inApp,
    complete: over,
  });
  const reportOver = useCallback(
    (over: boolean) => {
      setOver(over);
      if (!inApp) return;
      postKoraWebViewMessage(
        over ? KoraWebViewMessage.Over : KoraWebViewMessage.NotOver,
      );
    },
    [inApp],
  );

  if (!auth.loading && !auth.isAuthenticated) {
    return <Navigate to={actionPath} replace />;
  }
  return (
    <main
      aria-busy={auth.loading || undefined}
      className="flex h-dvh flex-col bg-white pt-(--impersonation-bar-height)"
    >
      {closeWebView && <KoraWebViewCloseStatus />}
      {!auth.loading && (
        <KoraActionReview
          actionId={actionId}
          extra={search.has(KORA_MORE_PARAM)}
          onClose={closeWebView ?? (() => void navigate(actionPath))}
          onWithdrawn={
            closeWebView ? closeKoraWebViewNow : () => void navigate(actionPath)
          }
          onOver={reportOver}
          completionActions={
            !offersNext
              ? null
              : inApp
                ? {
                    invite: {
                      onPress: () =>
                        postKoraWebViewMessage(KoraWebViewMessage.Invite),
                    },
                    taskPage: {
                      onPress: () =>
                        postKoraWebViewMessage(KoraWebViewMessage.TaskPage),
                    },
                  }
                : {
                    invite: { to: href("/invites") },
                    taskPage: { to: actionPath },
                  }
          }
          onIntroSeen={
            closeWebView
              ? () => postKoraWebViewMessage(KoraWebViewMessage.IntroSeen)
              : undefined
          }
          onGoHome={() => {
            continueHome();
            void navigate(href("/tasks"));
          }}
          next={
            inApp
              ? offersNext
                ? NoNextTask.Pending
                : NoNextTask.NotOffered
              : offerNext(next, (nextId) => {
                  continueInto(nextId);
                  void navigate(href("/actions/:id", { id: String(nextId) }));
                })
          }
        />
      )}
    </main>
  );
}

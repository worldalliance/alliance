import {
  KORA_MORE_PARAM,
  KORA_NEXT_TASK_PARAM,
  koraNextTask,
  koraOpenTask,
  KoraWebViewMessage,
} from "@alliance/common/kora";
import { useTaskFlowReturn } from "@alliance/shared/lib/TaskFlowReturnContext";
import {
  NoNextTask,
  offerNext,
  useNextTask,
  type NextTask,
} from "@alliance/shared/lib/useNextTask";
import { useState } from "react";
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
  useKoraAppBelow,
  useKoraWebViewClose,
  useKoraWebViewKeyboard,
} from "../../lib/koraWebView";

/** Names to the mobile app the page `next` leads to, or null when it leads nowhere yet. */
const nextMessage = (next: NextTask | NoNextTask): string | null => {
  if (typeof next === "object") return koraNextTask.message(next.action.id);
  return next === NoNextTask.NoneLeft ? KoraWebViewMessage.NextHome : null;
};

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
  // An app that didn't ask can't open another task.
  const offersNext = !closeWebView || search.has(KORA_NEXT_TASK_PARAM);
  const next = useNextTask({
    finishedActionId: actionId,
    loads: auth.isAuthenticated && offersNext,
    complete: over,
  });
  const appReady = useKoraAppBelow(closeWebView ? nextMessage(next) : null);

  if (!auth.loading && !auth.isAuthenticated) {
    return <Navigate to={actionPath} replace />;
  }
  return (
    <main
      aria-busy={auth.loading || undefined}
      className="flex h-dvh flex-col bg-white pt-(--impersonation-bar-height) has-data-reveals-below:bg-transparent"
    >
      {closeWebView && <KoraWebViewCloseStatus />}
      {!auth.loading && (
        <KoraActionReview
          actionId={actionId}
          extra={search.has(KORA_MORE_PARAM)}
          onClose={closeWebView ?? (() => void navigate(actionPath))}
          onViewTasks={
            closeWebView ? null : () => void navigate(href("/tasks"))
          }
          onWithdrawn={
            closeWebView ? closeKoraWebViewNow : () => void navigate(actionPath)
          }
          onOver={setOver}
          onIntroSeen={
            closeWebView
              ? () => postKoraWebViewMessage(KoraWebViewMessage.IntroSeen)
              : undefined
          }
          appBelow={closeWebView ? { ready: appReady } : undefined}
          onGoHome={() => {
            if (closeWebView) {
              postKoraWebViewMessage(KoraWebViewMessage.GoHome);
              return;
            }
            continueHome();
            void navigate(href("/tasks"));
          }}
          next={offerNext(next, (nextId) => {
            if (closeWebView) {
              postKoraWebViewMessage(koraOpenTask.message(nextId));
              return;
            }
            continueInto(nextId);
            void navigate(href("/actions/:id", { id: String(nextId) }));
          })}
        />
      )}
    </main>
  );
}

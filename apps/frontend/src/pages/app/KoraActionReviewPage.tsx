import {
  KORA_MORE_PARAM,
  KORA_NEXT_TASK_PARAM,
  koraOpenTaskMessage,
} from "@alliance/common/kora";
import { useTaskFlowReturn } from "@alliance/shared/lib/TaskFlowReturnContext";
import { useNextTask } from "@alliance/shared/lib/useNextTask";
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
  const { continueInto } = useTaskFlowReturn();
  // An app that didn't ask can't open another task.
  const offersNext = !closeWebView || search.has(KORA_NEXT_TASK_PARAM);
  const next = useNextTask({
    finishedActionId: actionId,
    loads: auth.isAuthenticated && offersNext,
    complete: true,
  });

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
          onViewTasks={
            closeWebView ? null : () => void navigate(href("/tasks"))
          }
          onWithdrawn={
            closeWebView ? closeKoraWebViewNow : () => void navigate(actionPath)
          }
          next={
            next && {
              ...next,
              onOpen: () => {
                if (closeWebView) {
                  postKoraWebViewMessage(koraOpenTaskMessage(next.action.id));
                  return;
                }
                continueInto(next.action.id);
                void navigate(
                  href("/actions/:id", { id: String(next.action.id) }),
                );
              },
            }
          }
        />
      )}
    </main>
  );
}

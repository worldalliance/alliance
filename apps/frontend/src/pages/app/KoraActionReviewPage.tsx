import { href, Navigate, useNavigate, useParams } from "react-router";
import { z } from "zod";
import KoraActionReview from "../../components/KoraActionReview";
import { KoraWebViewCloseStatus } from "../../components/projects/safer-chatbots-for-children-26/KoraWebViewCloseStatus";
import { useAuth } from "../../lib/AuthContext";
import {
  closeKoraWebViewNow,
  useKoraWebViewClose,
  useKoraWebViewKeyboard,
} from "../../lib/koraWebView";

/** A Kora review action's review on a page of its own, which the mobile app shows in a WebView. */
export default function KoraActionReviewPage() {
  const actionId = z.coerce.number().int().parse(useParams().id);
  const auth = useAuth();
  const navigate = useNavigate();
  const closeWebView = useKoraWebViewClose(auth.isAuthenticated);
  useKoraWebViewKeyboard();
  const actionPath = href("/actions/:id", { id: String(actionId) });

  if (!auth.loading && !auth.isAuthenticated) {
    return <Navigate to={actionPath} replace />;
  }
  return (
    <main
      aria-busy={auth.loading || undefined}
      className="flex h-dvh flex-col bg-white"
    >
      {closeWebView && <KoraWebViewCloseStatus />}
      {!auth.loading && (
        <KoraActionReview
          actionId={actionId}
          onClose={closeWebView ?? (() => void navigate(actionPath))}
          onViewTasks={
            closeWebView ? null : () => void navigate(href("/tasks"))
          }
          onWithdrawn={
            closeWebView ? closeKoraWebViewNow : () => void navigate(actionPath)
          }
        />
      )}
    </main>
  );
}

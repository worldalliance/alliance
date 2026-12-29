import { KORA_PROJECT_PATH, KoraReviewPhase } from "@alliance/common/kora";
import type { KoraReviewStateDto } from "@alliance/shared/client";
import { koraIntroSeenKey } from "@alliance/shared/lib/koraIntro";
import { cn } from "@alliance/shared/styles/util";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import { href, Navigate, useNavigate } from "react-router";
import { z } from "zod";
import { useAuth } from "../../../lib/AuthContext";
import {
  useKoraWebViewClose,
  useKoraWebViewKeyboard,
} from "../../../lib/koraWebView";
import { socialPreviewMeta } from "../../../lib/socialPreviewMeta";
import { NAV_HEIGHT } from "../../../site/Navbar";
import { SiteRoot } from "../../../site/PageShell";
import { SITE_COL } from "../../../site/ui";
import KoraIntroGate from "../../KoraActionIntro";
import TaskFlowHeader from "../../taskflow/TaskFlowHeader";
import { REVIEW_COPY } from "./copy";
import { KoraNavbar } from "./KoraNavbar";
import { KoraAssignmentReview } from "./KoraReviewTool";
import { KoraWebViewCloseStatus } from "./KoraWebViewCloseStatus";
import { useKoraParticipant } from "./useKoraParticipant";
import { useKoraReview } from "./useKoraReview";

export const SIGN_IN_TO_REVIEW = `${KORA_PROJECT_PATH}?next=review`;

export function meta() {
  return socialPreviewMeta({
    title: "Review transcripts — Safer Chatbots for Children",
    description: "Review chatbot transcripts for the Alliance and KORA.",
    url: `${KORA_PROJECT_PATH}/review`,
  });
}

const THANKS = (
  <h1 id="kora-thanks" className="site-display text-4xl font-medium">
    {REVIEW_COPY.thanksHeading}
  </h1>
);

function Finished({
  state,
  more,
}: {
  state: KoraReviewStateDto;
  more: ReturnType<typeof useKoraReview>["more"];
}) {
  if (!state.reviewed) {
    return <p role="status">{REVIEW_COPY.noneLeft}</p>;
  }
  return (
    <section className="flex flex-col gap-4" aria-labelledby="kora-thanks">
      {THANKS}
      <p className="text-lg">{REVIEW_COPY.thanksBody}</p>
      {state.extraReviews > 0 && (
        <p>{REVIEW_COPY.extraReviews(state.extraReviews)}</p>
      )}
      {state.phase === KoraReviewPhase.NoneLeft ? (
        <p role="status">{REVIEW_COPY.noneLeft}</p>
      ) : (
        <Button
          color={ButtonColor.Black}
          className="self-start"
          disabled={more.isPending}
          onClick={() => more.mutate()}
        >
          {REVIEW_COPY.reviewMore}
        </Button>
      )}
      {more.isError && (
        <p role="alert" className="text-red-700">
          {REVIEW_COPY.loadFailed}
        </p>
      )}
    </section>
  );
}

export default function KoraReviewPage() {
  const member = useAuth();
  const { query: participantQuery } = useKoraParticipant();
  const signedIn =
    member.isAuthenticated || Boolean(participantQuery.data?.participant);
  const review = useKoraReview(signedIn);
  const navigate = useNavigate();
  const closeWebView = useKoraWebViewClose(signedIn);
  useKoraWebViewKeyboard();
  const close = closeWebView ?? (() => void navigate(KORA_PROJECT_PATH));
  const frame = (children: React.ReactNode, busy = false) => (
    <SiteRoot className="flex h-dvh min-h-0 flex-col bg-white">
      {closeWebView ? <KoraWebViewCloseStatus /> : <KoraNavbar hideNavLinks />}
      <main
        aria-busy={busy || undefined}
        className="flex min-h-0 flex-1 flex-col"
        style={{ paddingTop: closeWebView ? 0 : NAV_HEIGHT }}
      >
        {children}
      </main>
    </SiteRoot>
  );
  const shell = (children: React.ReactNode, busy = false) =>
    frame(
      <div className="min-h-0 flex-1 overflow-y-auto">
        {closeWebView && (
          <TaskFlowHeader
            onClose={closeWebView}
            disabled={false}
            progressSaved={false}
            onWithdraw={null}
          />
        )}
        {children}
      </div>,
      busy,
    );

  if (member.loading || participantQuery.isPending) {
    return shell(null, true);
  }
  if (!signedIn) return <Navigate to={SIGN_IN_TO_REVIEW} replace />;
  if (review.query.isPending) return shell(null, true);
  if (review.query.isError) {
    return shell(
      <p role="alert" className={cn(SITE_COL, "py-10 text-red-700")}>
        {REVIEW_COPY.loadFailed}
      </p>,
    );
  }
  const state = review.query.data;
  const phase = z.enum(KoraReviewPhase).parse(state.phase);
  switch (phase) {
    case KoraReviewPhase.NotActive:
      return <Navigate to={KORA_PROJECT_PATH} replace />;
    case KoraReviewPhase.Reviewing:
      return frame(
        // `site-sans` gives the intro and review the member app's face, as members see them.
        <div className="site-sans contents">
          <KoraIntroGate
            seenKey={koraIntroSeenKey.reviewer(state.reviewerId)}
            introActionId={null}
          >
            {(intro) => (
              <KoraAssignmentReview
                state={state}
                onClose={close}
                onInfo={intro.show}
                onComplete={() => void review.refresh()}
              />
            )}
          </KoraIntroGate>
        </div>,
      );
    case KoraReviewPhase.Finished:
    case KoraReviewPhase.NoneLeft:
      // Members review more from their completed task, never from here.
      if (member.isAuthenticated)
        return <Navigate to={href("/tasks")} replace />;
      return shell(
        <div className={cn(SITE_COL, "max-w-2xl py-12")}>
          <Finished state={state} more={review.more} />
        </div>,
      );
    default:
      throw new Error(`unknown phase: ${phase satisfies never}`);
  }
}

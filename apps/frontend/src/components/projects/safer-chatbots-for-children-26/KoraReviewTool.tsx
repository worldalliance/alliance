import {
  KoraSaveState,
  mountKoraReview,
  type KoraReviewHandle,
  type KoraReviewOptions,
} from "@alliance/kora-review";
import {
  parseKoraCategories,
  parseKoraExport,
  parseKoraTranscript,
} from "@alliance/kora-review/parse";
import "@alliance/kora-review/style.css";
import type { KoraReviewStateDto } from "@alliance/shared/client";
import { useInvalidateVisibilityContext } from "@alliance/shared/lib/useVisibilityContext";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  clearKoraCloseFailure,
  KORA_CLOSE_REPORTS_SAVE,
  registerKoraWebViewFlush,
  useKoraCloseState,
} from "../../../lib/koraWebView";
import { REVIEW_COPY } from "./copy";
import {
  nextKoraTranscript,
  saveKoraExport,
  stopKoraAssignment,
} from "./useKoraReview";

export type KoraToolOptions = Omit<
  KoraReviewOptions,
  "onComplete" | "onSaveStateChange" | "onClose" | "onWithdraw" | "onInfo"
>;

/** Remounts whenever `options` changes identity, so memoize it. */
export function KoraReviewTool({
  options,
  onComplete,
  onClose,
  onWithdraw,
  onInfo,
  infoHidden = false,
}: {
  options: KoraToolOptions;
  onComplete: () => void;
  /** Given, the tool's screens show a close button. */
  onClose?: () => void;
  /** Given, the tool's screens show a withdraw button. */
  onWithdraw?: () => void;
  /** Given, the tool's screens show an Info button. */
  onInfo?: () => void;
  /** Hides the Info button without remounting the tool. */
  infoHidden?: boolean;
}) {
  const mountAt = useRef<HTMLDivElement>(null);
  const handle = useRef<KoraReviewHandle | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const closeReportsSave = KORA_CLOSE_REPORTS_SAVE[useKoraCloseState()];
  const completed = useRef(onComplete);
  completed.current = onComplete;
  const closed = useRef(onClose);
  closed.current = onClose;
  const closable = onClose !== undefined;
  const withdrawing = useRef(onWithdraw);
  withdrawing.current = onWithdraw;
  const withdrawable = onWithdraw !== undefined;
  const informed = useRef(onInfo);
  informed.current = onInfo;
  const hasInfo = onInfo !== undefined;
  const hidingInfo = useRef(infoHidden);
  hidingInfo.current = infoHidden;

  useEffect(() => {
    if (!mountAt.current) return;
    const mounted = mountKoraReview(mountAt.current, {
      ...options,
      onComplete: () => completed.current(),
      onSaveStateChange: (saveState) => {
        switch (saveState) {
          case KoraSaveState.Failed:
            return setSaveFailed(true);
          case KoraSaveState.Saved:
            setSaveFailed(false);
            return clearKoraCloseFailure();
          default:
            saveState satisfies never;
        }
      },
      onClose: closable ? () => closed.current?.() : undefined,
      onWithdraw: withdrawable ? () => withdrawing.current?.() : undefined,
      onInfo: hasInfo ? () => informed.current?.() : undefined,
    });
    mounted.setInfoHidden(hidingInfo.current);
    handle.current = mounted;
    const unregisterFlush = registerKoraWebViewFlush(mounted.flush);
    // Registered until the unmount's save settles, so a close waits on it.
    return () => {
      handle.current = null;
      void mounted.flush().finally(() => {
        unregisterFlush();
        mounted.unmount();
      });
    };
  }, [options, closable, withdrawable, hasInfo]);
  useEffect(() => handle.current?.setInfoHidden(infoHidden), [infoHidden]);

  return (
    <>
      {saveFailed && !closeReportsSave && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-3 bg-red-50 px-5 py-3 text-red-800"
        >
          <p>{REVIEW_COPY.saveFailed}</p>
          <button
            type="button"
            className="min-h-6 underline"
            onClick={() => void handle.current?.flush().catch(() => {})}
          >
            {REVIEW_COPY.retrySave}
          </button>
        </div>
      )}
      <div
        ref={mountAt}
        className="site-sans flex min-h-0 flex-1 flex-col *:flex-1 [--kora-color-accent:var(--color-green)]"
      />
    </>
  );
}

export function KoraAssignmentReview({
  state,
  onComplete,
  onClose,
  onWithdraw,
  onInfo,
  infoHidden,
}: {
  state: KoraReviewStateDto;
  onComplete: () => void;
  onClose: () => void;
  onWithdraw?: () => void;
  onInfo?: () => void;
  infoHidden?: boolean;
}) {
  const assignment = state.assignment;
  const invalidateVisibilityContext = useInvalidateVisibilityContext();
  const options = useMemo(
    (): KoraToolOptions | null =>
      assignment
        ? {
            reviewerId: state.reviewerId,
            assignment: {
              batchId: assignment.id,
              budgetSeconds: assignment.budgetSeconds,
              transcripts: assignment.transcripts.map((t) => ({
                transcript: parseKoraTranscript(t.transcript),
                contentHash: t.contentHash,
                estimatedSeconds: t.estimatedSeconds,
              })),
            },
            savedExport: assignment.savedExport
              ? parseKoraExport(assignment.savedExport)
              : null,
            collectProfile: state.collectProfile,
            collectExitSurvey: assignment.collectExitSurvey,
            optOutCategories: parseKoraCategories(state.optOutCategories),
            save: (exported) => saveKoraExport(assignment.id, { ...exported }),
            // Called once the finished transcript is saved, which can make `reviewedKoraTranscript` true.
            next: () => {
              invalidateVisibilityContext();
              return nextKoraTranscript(assignment.id);
            },
            stop:
              assignment.budgetSeconds === null
                ? () => stopKoraAssignment(assignment.id)
                : undefined,
          }
        : null,
    [
      assignment,
      state.reviewerId,
      state.collectProfile,
      state.optOutCategories,
      invalidateVisibilityContext,
    ],
  );
  return (
    options && (
      <KoraReviewTool
        options={options}
        onComplete={onComplete}
        onClose={onClose}
        onWithdraw={onWithdraw}
        onInfo={onInfo}
        infoHidden={infoHidden}
      />
    )
  );
}

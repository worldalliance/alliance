import { mountKoraReview } from "@alliance/kora-review";
import { parseKoraTranscript } from "@alliance/kora-review/parse";
import "@alliance/kora-review/style.css";
import type { KoraTranscriptPreviewDto } from "@alliance/shared/client";
import { useEffect, useRef } from "react";
import { cn } from "../../ui/cn";

/** The review tool on one transcript, as reviewers see it, saving nothing. */
export function KoraReviewPreview({
  preview,
  batchId,
  className,
}: {
  preview: KoraTranscriptPreviewDto | undefined;
  /** Echoed as the export's batchId, which nothing stores. */
  batchId: string;
  className?: string;
}) {
  const mountAt = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!preview || !mountAt.current) return;
    const handle = mountKoraReview(mountAt.current, {
      reviewerId: "admin-preview",
      assignment: {
        batchId,
        budgetSeconds: preview.estimatedSeconds,
        transcripts: [
          {
            transcript: parseKoraTranscript(preview.transcript),
            contentHash: preview.contentHash,
            estimatedSeconds: preview.estimatedSeconds,
          },
        ],
      },
      savedExport: null,
      collectProfile: false,
      collectExitSurvey: false,
      save: () => Promise.resolve(),
      next: () => Promise.resolve(null),
      onComplete: () => {},
      onSaveStateChange: () => {},
    });
    return () => handle.unmount();
  }, [preview, batchId]);

  return (
    <div ref={mountAt} className={cn("isolate min-h-0 flex-1", className)} />
  );
}

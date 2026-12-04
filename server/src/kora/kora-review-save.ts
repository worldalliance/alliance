import { KoraReviewStatus } from "@alliance/common/kora";
import { R, type Result } from "@alliance/common/result";
import { exportSchema } from "@alliance/kora-review/schemas";
import type { KoraExport } from "@alliance/kora-review/types";
import type { Logger } from "@nestjs/common";
import { type EntityManager, In, IsNull } from "typeorm";
import { KoraAssignmentTranscript } from "./entities/kora-assignment-transcript.entity";
import { KoraAssignment } from "./entities/kora-assignment.entity";
import { KoraReviewer } from "./entities/kora-reviewer.entity";
import { KoraTranscript } from "./entities/kora-transcript.entity";
import {
  changedResults,
  checkExport,
  resultTranscriptIds,
  withoutResultsFor,
} from "./kora-export-check";
import { currentExport } from "./kora-export-upgrade";
import { heldRows, loadedTranscript, releaseExpired } from "./kora-pool";
import { redactExport } from "./kora-redact";
import { koraAjv, storedTranscript } from "./kora-upload";

export enum KoraSaveError {
  NotFound = "not_found",
  Invalid = "invalid",
}

export type KoraSaved = { completed: boolean; removed: string[] };

export type KoraSaveRefusal =
  | { error: KoraSaveError.NotFound }
  | { error: KoraSaveError.Invalid; reason: string };

const validExport = koraAjv().compile<KoraExport>(exportSchema);

/** Saves the review tool's export to the reviewer's assignment, inside the caller's locked transaction. */
export async function saveExport(
  manager: EntityManager,
  params: {
    reviewer: KoraReviewer;
    assignment: KoraAssignment;
    exported: Record<string, unknown>;
    logger: Logger;
  },
): Promise<Result<KoraSaved, KoraSaveRefusal>> {
  const { reviewer, assignment, exported: received, logger } = params;
  await releaseExpired(manager, assignment.id);
  const held = await heldRows(manager, assignment.id);
  const { removed, dropped } = await droppedFrom(manager, {
    exported: received,
    assignmentId: assignment.id,
    held,
  });
  const exported = withoutResultsFor(received, dropped);
  const checked = checkExport({
    exported,
    validate: validExport,
    reviewerId: reviewer.id,
    assignmentId: assignment.id,
    transcripts: held.map((row) => {
      const transcript = loadedTranscript(row);
      return {
        id: row.transcriptId,
        contentHash: transcript.contentHash,
        conversation: storedTranscript(transcript).conversation,
      };
    }),
  });
  if (!checked.ok) {
    logger.warn(
      `Refused Kora export for assignment ${assignment.id}: it ${checked.error}`,
    );
    return R.failure<KoraSaveRefusal>({
      error: KoraSaveError.Invalid,
      reason: checked.error,
    });
  }
  const { statuses, profileAnswered, optOutCategories } = checked.value;
  const now = new Date();
  const changed = changedResults(currentExport(assignment.export), exported);
  await manager.update(
    KoraAssignment,
    { id: assignment.id },
    {
      export: redactExport(exported),
      lastActivityAt: now,
    },
  );
  for (const [transcriptId, status] of statuses) {
    await manager.update(
      KoraAssignmentTranscript,
      { assignmentId: assignment.id, transcriptId },
      changed.has(transcriptId) ? { status, lastActivityAt: now } : { status },
    );
  }
  if (optOutCategories.length > 0) {
    await manager.query(
      `UPDATE "kora_reviewer" SET "optOutCategories" = ARRAY(
         SELECT DISTINCT unnest("optOutCategories" || $2::text[]) ORDER BY 1
       ) WHERE "id" = $1`,
      [reviewer.id, optOutCategories],
    );
  }
  if (profileAnswered && !reviewer.profileAnsweredAt) {
    await manager.update(
      KoraReviewer,
      { id: reviewer.id },
      { profileAnsweredAt: now },
    );
  }
  return R.success({
    completed: assignment.completedAt !== null,
    removed,
  });
}

/**
 * Results to drop for transcripts no longer in the assignment, released or
 * taken out by a retire or delete, which a tool loaded before still sends.
 * The save reports them so the tool swaps them.
 */
async function droppedFrom(
  manager: EntityManager,
  params: {
    exported: Record<string, unknown>;
    assignmentId: string;
    held: KoraAssignmentTranscript[];
  },
): Promise<{ removed: string[]; dropped: Set<string> }> {
  const heldIds = new Set(params.held.map((row) => row.transcriptId));
  const unheld = resultTranscriptIds(params.exported).filter(
    (id) => !heldIds.has(id),
  );
  if (unheld.length === 0) return { removed: [], dropped: new Set() };
  const releasedRows = await manager.find(KoraAssignmentTranscript, {
    where: {
      assignmentId: params.assignmentId,
      transcriptId: In(unheld),
      status: KoraReviewStatus.Released,
    },
    select: { transcriptId: true },
  });
  const released = releasedRows.map((r) => r.transcriptId);
  const live = await manager.find(KoraTranscript, {
    where: { id: In(unheld), batch: { retiredAt: IsNull() } },
    select: { id: true },
  });
  const liveIds = new Set(live.map((t) => t.id));
  const dropped = new Set([
    ...released,
    ...unheld.filter((id) => !liveIds.has(id)),
  ]);
  return { removed: [...dropped], dropped };
}

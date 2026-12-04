import {
  KORA_STATUSES_IN_ASSIGNMENT,
  KoraReviewStatus,
} from "@alliance/common/kora";
import { type EntityManager, IsNull, Not } from "typeorm";
import { KoraAssignment } from "./entities/kora-assignment.entity";
import type { KoraAssignmentProgress, KoraOffer } from "./kora-home";
import { openAssignment } from "./kora-open-assignment";
import { candidates, earliestClose, newestOpenBatch } from "./kora-pool";

/** Reads only: an offer reserves nothing until `more` starts it. `extra` is whether `more` would start an extra assignment. */
export async function koraOffer(
  manager: EntityManager,
  params: { reviewerId: string; extra: boolean },
): Promise<KoraOffer | null> {
  const newest = await newestOpenBatch(manager);
  if (!newest) return null;
  const available = await candidates(manager, params);
  if (available.length === 0) return null;
  return {
    releasedAt: newest.createdAt,
    closesAt: earliestClose(available),
  };
}

/**
 * Whether a member's `more` would give them something to review: an open
 * assignment to resume or a new one, and only once they have finished one.
 */
export async function koraMemberCanReviewMore(
  manager: EntityManager,
  reviewerId: string,
): Promise<boolean> {
  const finished = await manager.existsBy(KoraAssignment, {
    reviewerId,
    completedAt: Not(IsNull()),
  });
  if (!finished) return false;
  const open = await manager.existsBy(
    KoraAssignment,
    openAssignment({ reviewerId }),
  );
  return (
    open || (await koraOffer(manager, { reviewerId, extra: true })) !== null
  );
}

export function koraProgress(
  manager: EntityManager,
  reviewerId: string,
): Promise<KoraAssignmentProgress[]> {
  return manager.query(
    `SELECT a."id", a."actionId", a."createdAt", a."closesAt", a."completedAt",
       MAX(b."createdAt") AS "releasedAt",
       COUNT(at."transcriptId") FILTER (WHERE at."status" = ANY($2))::int AS "held",
       COUNT(at."transcriptId") FILTER (WHERE at."status" = $3)::int AS "progress",
       COALESCE(SUM(t."estimatedSeconds") FILTER (WHERE at."status" = $3), 0)::int AS "reviewedSeconds"
     FROM "kora_assignment" a
     LEFT JOIN "kora_assignment_transcript" at ON at."assignmentId" = a."id"
     LEFT JOIN "kora_transcript" t ON t."id" = at."transcriptId"
     LEFT JOIN "kora_batch" b ON b."id" = t."batchId"
     WHERE a."reviewerId" = $1 AND a."deletedAt" IS NULL
     GROUP BY a."id"`,
    [reviewerId, KORA_STATUSES_IN_ASSIGNMENT, KoraReviewStatus.Done],
  );
}

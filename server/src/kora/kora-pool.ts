import { KORA_IN_ASSIGNMENT, KoraReviewStatus } from "@alliance/common/kora";
import type { EntityManager } from "typeorm";
import { KoraAssignmentTranscript } from "./entities/kora-assignment-transcript.entity";
import type { KoraAssignment } from "./entities/kora-assignment.entity";
import { KoraBatch } from "./entities/kora-batch.entity";
import { KoraTranscript } from "./entities/kora-transcript.entity";
import { type Candidate, pickNext } from "./kora-assignment-pick";
import { WORDS_PER_MINUTE } from "./kora-upload";

export const KORA_RELEASE_AFTER_HOURS = 24;

/** An assignment started from a Kora review action holds this much estimated review time. */
export const KORA_ACTION_BUDGET_SECONDS = 12 * 60;

/** A transcript with more words than this takes longer than an action's budget to read. */
const KORA_LONG_WORDS = (KORA_ACTION_BUDGET_SECONDS / 60) * WORDS_PER_MINUTE;

/** Transcript `t` is long; an uncounted one counts as long. */
export const LONG_TRANSCRIPT = `COALESCE(t."wordCount" > ${KORA_LONG_WORDS}, true)`;

/** Null for an assignment not started from an action, which gives transcripts until the reviewer stops. */
export function budgetSeconds(assignment: {
  actionId: number | null;
}): number | null {
  return assignment.actionId === null ? null : KORA_ACTION_BUDGET_SECONDS;
}

const RELEASE_WINDOW = `make_interval(hours => ${KORA_RELEASE_AFTER_HOURS})`;

/** Batch `b` is open: its transcripts can be given to reviewers. */
export const OPEN_BATCH = `b."retiredAt" IS NULL AND (b."closesAt" IS NULL OR b."closesAt" > now())`;

/**
 * Reviews counting toward transcript `t`'s target: finished ones, and pending
 * ones changed within the release window in assignments not yet closed.
 */
export const COUNTED_REVIEWS = `(
  SELECT COUNT(*)::int FROM "kora_assignment_transcript" at
  JOIN "kora_assignment" a ON a."id" = at."assignmentId"
  WHERE at."transcriptId" = t."id" AND a."deletedAt" IS NULL
    AND (at."status" = '${KoraReviewStatus.Done}' OR (at."status" = '${KoraReviewStatus.Pending}'
      AND a."completedAt" IS NULL
      AND at."lastActivityAt" > now() - ${RELEASE_WINDOW}
      AND (a."closesAt" IS NULL OR a."closesAt" > now())))
)`;

export type BatchCandidate = Candidate & { closesAt: Date | null };

export function newestOpenBatch(
  manager: EntityManager,
): Promise<KoraBatch | null> {
  return manager
    .createQueryBuilder(KoraBatch, "b")
    .where(OPEN_BATCH)
    .orderBy(`b."createdAt"`, "DESC")
    .getOne();
}

/**
 * Transcripts in open batches this reviewer hasn't had, released ones
 * included, outside the categories they opted out of, with how many reviews
 * each still needs. Long ones only for a participant or an `extra` assignment.
 */
export async function candidates(
  manager: EntityManager,
  params: { reviewerId: string; extra: boolean },
): Promise<BatchCandidate[]> {
  const rows: BatchCandidate[] = await manager.query(
    `SELECT t."id", t."category", t."estimatedSeconds", b."closesAt",
         b."reviewsPerTranscript" - ${COUNTED_REVIEWS} AS "deficit"
       FROM "kora_transcript" t
       JOIN "kora_batch" b ON b."id" = t."batchId"
       WHERE ${OPEN_BATCH} AND NOT EXISTS (
         SELECT 1 FROM "kora_assignment_transcript" mine
         JOIN "kora_assignment" a ON a."id" = mine."assignmentId"
         WHERE mine."transcriptId" = t."id" AND a."reviewerId" = $1
           AND a."deletedAt" IS NULL
       ) AND NOT EXISTS (
         SELECT 1 FROM "kora_reviewer" r
         WHERE r."id" = $1 AND t."category" = ANY(r."optOutCategories")
       ) AND (NOT ${LONG_TRANSCRIPT} OR $2 OR EXISTS (
         SELECT 1 FROM "kora_reviewer" r
         WHERE r."id" = $1 AND r."participantId" IS NOT NULL
       ))`,
    [params.reviewerId, params.extra],
  );
  return rows.filter((r) => r.deficit > 0);
}

export function earliestClose(candidates: BatchCandidate[]): Date | null {
  return candidates.reduce<Date | null>(
    (earliest, c) =>
      c.closesAt && (!earliest || c.closesAt < earliest)
        ? c.closesAt
        : earliest,
    null,
  );
}

/** Releases the assignment's pending transcripts left unchanged past the window, returning their ids. */
export async function releaseExpired(
  manager: EntityManager,
  assignmentId: string,
): Promise<string[]> {
  const [rows]: [{ transcriptId: string }[], number] = await manager.query(
    `UPDATE "kora_assignment_transcript" SET "status" = $2
     WHERE "assignmentId" = $1 AND "status" = $3
       AND "lastActivityAt" <= now() - ${RELEASE_WINDOW}
     RETURNING "transcriptId"`,
    [assignmentId, KoraReviewStatus.Released, KoraReviewStatus.Pending],
  );
  return rows.map((r) => r.transcriptId);
}

export const inAssignment = <T extends { status: KoraReviewStatus }>(
  rows: T[],
): T[] => rows.filter((r) => KORA_IN_ASSIGNMENT[r.status]);

/** The assignment's transcripts the tool loads, opted-out ones included, in the order they were given. */
export function heldRows(
  manager: EntityManager,
  assignmentId: string,
): Promise<KoraAssignmentTranscript[]> {
  return manager
    .createQueryBuilder(KoraAssignmentTranscript, "at")
    .innerJoinAndSelect("at.transcript", "t")
    .where(`at."assignmentId" = :assignmentId`, { assignmentId })
    .andWhere(`at."status" <> :released`, {
      released: KoraReviewStatus.Released,
    })
    .orderBy("at.position", "ASC")
    .getMany();
}

/**
 * The transcript the reviewer should review next: the pending one the
 * assignment holds, else a newly picked one that fits its budget, else null.
 * Run under the reviewer's lock.
 */
export async function bindNext(
  manager: EntityManager,
  assignment: KoraAssignment,
): Promise<KoraTranscript | null> {
  await releaseExpired(manager, assignment.id);
  const held = inAssignment(await heldRows(manager, assignment.id)).map(
    (r) => ({ status: r.status, transcript: loadedTranscript(r) }),
  );
  const pending = held.find((r) => r.status === KoraReviewStatus.Pending);
  if (pending) return pending.transcript;
  const budget = budgetSeconds(assignment);
  const picked = pickNext({
    candidates: await candidates(manager, assignment),
    bound: held.map((r) => r.transcript.category),
    remainingSeconds:
      budget === null
        ? null
        : budget -
          held.reduce((sum, r) => sum + r.transcript.estimatedSeconds, 0),
    random: Math.random,
  });
  if (!picked) return null;
  const position: number = (
    await manager.query(
      `SELECT COALESCE(MAX("position") + 1, 0)::int AS "next"
       FROM "kora_assignment_transcript" WHERE "assignmentId" = $1`,
      [assignment.id],
    )
  )[0].next;
  await manager.insert(KoraAssignmentTranscript, {
    assignmentId: assignment.id,
    transcriptId: picked.id,
    position,
    status: KoraReviewStatus.Pending,
  });
  return manager.findOneByOrFail(KoraTranscript, { id: picked.id });
}

export function loadedTranscript(
  row: KoraAssignmentTranscript,
): KoraTranscript {
  if (!row.transcript) {
    throw new Error(`transcript ${row.transcriptId} wasn't loaded`);
  }
  return row.transcript;
}

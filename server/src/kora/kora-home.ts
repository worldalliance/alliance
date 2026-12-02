import { KoraUserBatchStatus } from "@alliance/common/kora";
import { budgetSeconds } from "./kora-pool";

export type KoraAssignmentProgress = {
  id: string;
  actionId: number | null;
  createdAt: Date;
  releasedAt: Date | null;
  closesAt: Date | null;
  completedAt: Date | null;
  /** Not released. */
  held: number;
  /** Done or opted out. */
  progress: number;
  /** Estimated seconds of the transcripts counted in `progress`. */
  reviewedSeconds: number;
  /** Done only. */
  ranked: number;
};

export type KoraOffer = {
  releasedAt: Date;
  closesAt: Date | null;
};

export type KoraUserBatch = {
  /** Null for an offer, which has no assignment until the participant starts it. */
  id: string | null;
  status: KoraUserBatchStatus;
  releasedAt: Date;
  closesAt: Date | null;
  progress: number;
  /** Null once it isn't open, and for one without a budget, which goes on until the reviewer stops. */
  remainingMinutes: number | null;
};

export type KoraHome = {
  totalRanked: number;
  /** Newest first. */
  userBatches: KoraUserBatch[];
};

function statusOf(
  assignment: Pick<KoraAssignmentProgress, "completedAt" | "closesAt">,
  now: Date,
): KoraUserBatchStatus {
  if (assignment.completedAt) return KoraUserBatchStatus.Done;
  if (assignment.closesAt && assignment.closesAt <= now) {
    return KoraUserBatchStatus.Closed;
  }
  return KoraUserBatchStatus.Open;
}

function remainingMinutes(assignment: KoraAssignmentProgress): number | null {
  const budget = budgetSeconds(assignment);
  if (budget === null) return null;
  return Math.max(0, Math.ceil((budget - assignment.reviewedSeconds) / 60));
}

/** The offer shows only while no assignment is open. */
export function koraHome(params: {
  now: Date;
  assignments: KoraAssignmentProgress[];
  offer: KoraOffer | null;
}): KoraHome {
  const rows = params.assignments
    .filter((a) => a.held > 0)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .map((a): KoraUserBatch => {
      const status = statusOf(a, params.now);
      return {
        id: a.id,
        status,
        releasedAt: a.releasedAt ?? a.createdAt,
        closesAt: a.closesAt,
        progress: a.progress,
        remainingMinutes:
          status === KoraUserBatchStatus.Open ? remainingMinutes(a) : null,
      };
    });
  const open = rows.some((r) => r.status === KoraUserBatchStatus.Open);
  const offer: KoraUserBatch[] =
    params.offer && !open
      ? [
          {
            id: null,
            status: KoraUserBatchStatus.Ready,
            releasedAt: params.offer.releasedAt,
            closesAt: params.offer.closesAt,
            progress: 0,
            remainingMinutes: null,
          },
        ]
      : [];
  return {
    totalRanked: params.assignments.reduce((sum, a) => sum + a.ranked, 0),
    userBatches: [...offer, ...rows],
  };
}

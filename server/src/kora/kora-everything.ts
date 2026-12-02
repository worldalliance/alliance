import type { KoraLoggedEvent } from "./kora-batch-actions.service";
import type { KoraBatchSummary } from "./kora-batch.service";
import type { buildKoraSpecExport } from "./kora-spec-export";

export type KoraEverythingInput = {
  generatedAt: Date;
  kora: ReturnType<typeof buildKoraSpecExport>;
  reviews: Record<string, unknown>[];
  batches: KoraBatchSummary[];
  events: KoraLoggedEvent[];
  /** Reviewers not soft-deleted; events naming any other reviewer are left out. */
  reviewerIds: Set<string>;
};

export function buildKoraEverything(input: KoraEverythingInput) {
  const events = input.events
    .filter(
      ({ event }) =>
        event.reviewerId === null || input.reviewerIds.has(event.reviewerId),
    )
    .toSorted(
      (a, b) => a.event.createdAt.getTime() - b.event.createdAt.getTime(),
    );
  const batches = input.batches.toSorted(
    (a, b) => a.batch.createdAt.getTime() - b.batch.createdAt.getTime(),
  );
  return {
    export: {
      generated_at: input.generatedAt.toISOString(),
      counts: {
        reviews: input.reviews.length,
        batches: batches.length,
        batch_events: events.length,
      },
    },
    kora: input.kora,
    reviews: input.reviews,
    batches,
    batch_events: events,
  };
}

export type KoraEverything = ReturnType<typeof buildKoraEverything>;

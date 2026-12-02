import { KoraBatchEventKind } from "@alliance/common/kora";
import { KoraEverythingDto } from "./dto/kora-results.dto";
import { KoraBatchEvent } from "./entities/kora-batch-event.entity";
import { KoraBatch } from "./entities/kora-batch.entity";
import { buildKoraEverything } from "./kora-everything";
import { buildKoraSpecExport } from "./kora-spec-export";

const at = (day: number) => new Date(Date.UTC(2026, 11, day));

const event = (params: {
  id: string;
  day: number;
  reviewerId: string | null;
}) =>
  Object.assign(new KoraBatchEvent(), {
    id: params.id,
    kind: params.reviewerId
      ? KoraBatchEventKind.AssignmentCompleted
      : KoraBatchEventKind.Upload,
    batchId: "b1",
    batchUploadedAt: at(1),
    transcriptCount: 4,
    ratingCount: null,
    assignmentCount: null,
    assignmentId: params.reviewerId ? "a1" : null,
    reviewerId: params.reviewerId,
    adminId: params.reviewerId ? null : 7,
    adminName: params.reviewerId ? null : "[redacted]",
    createdAt: at(params.day),
  });

const batch = (id: string, day: number) =>
  Object.assign(new KoraBatch(), {
    id,
    transcriptsPerAssignment: null,
    reviewsPerTranscript: 3,
    retiredAt: id === "b1" ? at(5) : null,
    closesAt: at(30),
    createdAt: at(day),
  });

function everything() {
  const generatedAt = at(10);
  return buildKoraEverything({
    generatedAt,
    kora: buildKoraSpecExport({
      generatedAt,
      kind: "rolling",
      reviewers: [],
      assignments: [],
      conversations: new Map(),
    }),
    reviews: [{ batchId: "x", koraBatches: [] }],
    batches: [
      { batch: batch("b2", 3), transcriptCount: 2 },
      { batch: batch("b1", 1), transcriptCount: 4 },
    ],
    events: [
      {
        event: event({ id: "e3", day: 4, reviewerId: "kept" }),
        assignmentDeleted: false,
      },
      {
        event: event({ id: "e2", day: 3, reviewerId: "deleted" }),
        assignmentDeleted: false,
      },
      {
        event: event({ id: "e1", day: 1, reviewerId: null }),
        assignmentDeleted: false,
      },
    ],
    reviewerIds: new Set(["kept"]),
  });
}

test("orders batches and events oldest first, leaving out events naming deleted reviewers", () => {
  const e = everything();
  expect(e.batches.map((b) => b.batch.id)).toEqual(["b1", "b2"]);
  expect(e.batch_events.map((x) => x.event.id)).toEqual(["e1", "e3"]);
  expect(e.export).toEqual({
    generated_at: "2026-12-10T00:00:00.000Z",
    counts: { reviews: 1, batches: 2, batch_events: 2 },
  });
  expect(e.kora.export.kind).toBe("rolling");
});

test("keeps admins and the unused per-assignment size out of the file", () => {
  const json = JSON.parse(JSON.stringify(new KoraEverythingDto(everything())));
  expect(Object.keys(json)).toEqual([
    "export",
    "kora",
    "reviews",
    "batches",
    "batch_events",
  ]);
  for (const e of json.batch_events) {
    expect(e).not.toHaveProperty("adminName");
    expect(e).not.toHaveProperty("adminId");
  }
  expect(json.batches[0]).toEqual({
    id: "b1",
    reviewsPerTranscript: 3,
    retiredAt: "2026-12-05T00:00:00.000Z",
    closesAt: "2026-12-30T00:00:00.000Z",
    createdAt: "2026-12-01T00:00:00.000Z",
    transcriptCount: 4,
  });
});

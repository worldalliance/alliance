import { KoraUserBatchStatus } from "@alliance/common/kora";
import { type KoraAssignmentProgress, koraHome } from "./kora-home";

const now = new Date("2026-11-20T12:00:00Z");
const day = (d: number) => new Date(now.getTime() + d * 86_400_000);

const assignment = (
  overrides: Partial<KoraAssignmentProgress>,
): KoraAssignmentProgress => ({
  id: "a",
  actionId: null,
  createdAt: day(-1),
  releasedAt: day(-3),
  closesAt: day(5),
  completedAt: null,
  held: 10,
  progress: 0,
  reviewedSeconds: 0,
  ranked: 0,
  ...overrides,
});
const offer = { releasedAt: day(-3), closesAt: day(5) };

describe("koraHome", () => {
  it("names each assignment's status and lists the newest first", () => {
    const home = koraHome({
      now,
      offer: null,
      assignments: [
        assignment({ id: "done", createdAt: day(-9), completedAt: day(-8) }),
        assignment({ id: "open", createdAt: day(-1) }),
        assignment({ id: "closed", createdAt: day(-5), closesAt: now }),
      ],
    });
    expect(home.userBatches.map((b) => [b.id, b.status])).toEqual([
      ["open", KoraUserBatchStatus.Open],
      ["closed", KoraUserBatchStatus.Closed],
      ["done", KoraUserBatchStatus.Done],
    ]);
  });

  it("counts skipped pairs toward progress but not toward pairs ranked", () => {
    const home = koraHome({
      now,
      offer: null,
      assignments: [
        assignment({ id: "x", progress: 4, ranked: 3 }),
        assignment({ id: "y", completedAt: day(-1), progress: 10, ranked: 9 }),
      ],
    });
    expect(home.totalRanked).toBe(12);
    expect(home.userBatches[0]).toMatchObject({
      progress: 4,
      remainingMinutes: null,
    });
  });

  it("gives an action's assignment the minutes left of its budget by estimate", () => {
    const remaining = (reviewedSeconds: number) =>
      koraHome({
        now,
        offer: null,
        assignments: [assignment({ actionId: 7, reviewedSeconds })],
      }).userBatches[0].remainingMinutes;
    expect(remaining(0)).toBe(15);
    expect(remaining(10 * 60 + 1)).toBe(5);
    expect(remaining(20 * 60)).toBe(0);
  });

  it("gives minutes left only while an action's assignment is open", () => {
    const remaining = (overrides: Partial<KoraAssignmentProgress>) =>
      koraHome({
        now,
        offer: null,
        assignments: [
          assignment({ actionId: 7, reviewedSeconds: 600, ...overrides }),
        ],
      }).userBatches[0].remainingMinutes;
    expect(remaining({})).toBe(5);
    expect(remaining({ completedAt: day(-1) })).toBeNull();
    expect(remaining({ closesAt: day(-1) })).toBeNull();
  });

  it("shows an offer first, only while no assignment is open", () => {
    const finished = assignment({ completedAt: day(-1) });
    expect(
      koraHome({ now, offer, assignments: [finished] }).userBatches[0],
    ).toEqual({
      id: null,
      status: KoraUserBatchStatus.Ready,
      releasedAt: offer.releasedAt,
      closesAt: offer.closesAt,
      progress: 0,
      remainingMinutes: null,
    });
    expect(
      koraHome({ now, offer, assignments: [assignment({})] }).userBatches,
    ).toHaveLength(1);
  });

  it("leaves out an assignment a retire emptied, and falls back to its creation date", () => {
    const home = koraHome({
      now,
      offer: null,
      assignments: [
        assignment({ id: "empty", held: 0 }),
        assignment({ id: "kept", releasedAt: null }),
      ],
    });
    expect(home.userBatches).toEqual([
      expect.objectContaining({ id: "kept", releasedAt: day(-1) }),
    ]);
  });
});

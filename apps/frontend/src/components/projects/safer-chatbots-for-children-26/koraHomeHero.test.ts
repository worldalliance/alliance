import { KoraUserBatchStatus } from "@alliance/common/kora";
import type { KoraUserBatchDto } from "@alliance/shared/client";
import { expect, test } from "bun:test";
import { HeroAction, heroOf, showBatchTable } from "./koraHomeHero";

const local = (day: number) => new Date(2026, 10, day, 23, 59).toISOString();

const row = (overrides: Partial<KoraUserBatchDto>): KoraUserBatchDto => ({
  id: "a1",
  status: KoraUserBatchStatus.Open,
  releasedAt: local(17),
  closesAt: local(30),
  progress: 0,
  remainingMinutes: null,
  ...overrides,
});
const home = (...userBatches: KoraUserBatchDto[]) => ({
  totalRanked: 0,
  userBatches,
});

test("introduces the open user-batch before any conversation is reviewed", () => {
  expect(heroOf(home(row({})))).toEqual({
    status: null,
    closesAt: local(30),
    action: { kind: HeroAction.Continue, label: "Begin" },
    note: expect.stringMatching(/^In each conversation, /),
    stoppable: null,
  });
});

test("counts what's reviewed, offering to stop only a user-batch without a budget", () => {
  expect(heroOf(home(row({ progress: 3 })))).toMatchObject({
    action: { label: "Continue" },
    note: "3 reviewed",
    stoppable: "a1",
  });
  expect(heroOf(home(row({ progress: 2, remainingMinutes: 5 })))).toMatchObject(
    {
      note: "2 reviewed",
      stoppable: null,
    },
  );
});

test("leaves out the due date when the user-batch has no closing date", () => {
  expect(heroOf(home(row({ closesAt: null }))).closesAt).toBeNull();
});

test("thanks a participant who finished, offering another", () => {
  const ready = row({ id: null, status: KoraUserBatchStatus.Ready });
  const done = row({
    status: KoraUserBatchStatus.Done,
    progress: 10,
  });
  expect(heroOf(home(ready, done))).toEqual({
    status: "You reviewed 10 conversations. Thank you",
    closesAt: local(30),
    action: { kind: HeroAction.Start, label: "Review more" },
    note: null,
    stoppable: null,
  });
});

test("offers a fresh start after a closed user-batch", () => {
  const ready = row({ id: null, status: KoraUserBatchStatus.Ready });
  const closed = row({ status: KoraUserBatchStatus.Closed, progress: 4 });
  expect(heroOf(home(ready, closed))).toMatchObject({
    status: null,
    closesAt: local(30),
    action: { kind: HeroAction.Start, label: "Begin" },
    note: expect.stringMatching(/^In each conversation, /),
  });
});

test("says all caught up with nothing to review", () => {
  expect(heroOf(home(row({ status: KoraUserBatchStatus.Done })))).toEqual({
    status: "You’re all caught up",
    closesAt: null,
    action: null,
    note: "We’ll let you know when more conversations are ready.",
    stoppable: null,
  });
});

test("hides the table when its only row is the one the hero describes", () => {
  expect(showBatchTable(home())).toBe(false);
  expect(showBatchTable(home(row({})))).toBe(false);
  expect(showBatchTable(home(row({ status: KoraUserBatchStatus.Ready })))).toBe(
    false,
  );
  expect(showBatchTable(home(row({ status: KoraUserBatchStatus.Done })))).toBe(
    true,
  );
  expect(showBatchTable(home(row({}), row({ id: "a0" })))).toBe(true);
});

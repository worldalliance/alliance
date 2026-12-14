import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parseOutcome } from "./outcome";

const outcome = {
  outcome: "clean",
  summary: "Reviewed.",
  remaining: [],
  questions: "",
};
const ok = (changes: object) =>
  parseOutcome(JSON.stringify({ ...outcome, ...changes })).ok;

test("accepts a complete result", () => {
  expect(ok({})).toBe(true);
  expect(ok({ outcome: "questions", questions: "1. Which?" })).toBe(true);
});

test("rejects results the watcher couldn't act on", () => {
  expect(parseOutcome('{"outcome": "cle').ok).toBe(false);
  expect(ok({ outcome: "done" })).toBe(false);
  expect(ok({ summary: " " })).toBe(false);
  expect(ok({ outcome: "questions" })).toBe(false);
  const remaining = [{ tier: "must-fix", description: "Loses data" }];
  expect(ok({ remaining })).toBe(false);
  expect(ok({ outcome: "limit", remaining })).toBe(true);
});

test("the example in watcher-run.md is a result the watcher accepts", () => {
  const doc = readFileSync(
    path.join(import.meta.dir, "../skills/review-loop/watcher-run.md"),
    "utf8",
  );
  const example = /```json\n([\s\S]*?)```/.exec(doc)?.[1] ?? "";
  expect(parseOutcome(example).ok).toBe(true);
});

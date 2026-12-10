import { describe, expect, test } from "bun:test";
import { chooseLevel, Level, reviewLabels } from "./level";

const file = (path: string, lines = 10) => ({ path, lines });

describe("chooseLevel", () => {
  test("a numbered label wins over size and risk", () => {
    const files = [file("server/migrations/1-a.ts", 5000)];
    expect(chooseLevel(["review-1"], files).level).toBe(Level.Light);
  });

  test("the highest numbered label wins, with or without `review`", () => {
    const labels = ["review", "review-1", "review-3", "review-2"];
    expect(chooseLevel(labels, []).level).toBe(Level.Full);
  });

  test.each([
    "server/migrations/1-a.ts",
    "server/src/user/user.entity.ts",
    "server/src/auth/auth.service.ts",
    ".github/workflows/ci.yaml",
    ".github/actions/aws/action.yml",
    "deploy/nginx.conf",
    "terraform/main.tf",
  ])("%s gets a full review at any size", (path) => {
    expect(chooseLevel(["review"], [file(path, 1)]).level).toBe(Level.Full);
  });

  test.each([
    [100, Level.Light],
    [101, Level.Standard],
    [1000, Level.Standard],
    [1001, Level.Full],
  ])("%i lines of code get level %i", (lines, level) => {
    expect(chooseLevel(["review"], [file("a.ts", lines)]).level).toBe(level);
  });

  test("documents alone get a light review", () => {
    expect(chooseLevel(["review"], [file("docs/a.md", 500)]).level).toBe(
      Level.Light,
    );
  });

  test("generated files, lockfiles and provenance don't count", () => {
    const files = [
      file("docs/provenance/x/DECISIONS.md", 5000),
      file("bun.lock", 5000),
      file("apps/frontend/bun.lock", 5000),
      file("shared/client/types.gen.ts", 5000),
      file("server/src/__snapshots__/a.snap", 5000),
      file("a.ts", 20),
    ];
    expect(chooseLevel(["review"], files).level).toBe(Level.Light);
  });
});

test("reviewLabels ignores other labels", () => {
  expect(reviewLabels(["bug", "review", "review-mobile", "review-2"])).toEqual([
    "review",
    "review-2",
  ]);
});

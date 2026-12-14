import { beforeEach, describe, expect, test } from "bun:test";
import { NoResult } from "./agent";
import { OutcomeKind, Tier } from "./outcome";
import { Resume, StageKind } from "./run";
import { FAILED, Fixture, PASSED, PENDING } from "./watcher-fixture";

const SETTLED_MS = 120_000;

let f: Fixture;

beforeEach(() => {
  f = new Fixture();
});

async function ticks(count: number): Promise<void> {
  for (let i = 0; i < count; i++) await f.watcher.tick();
}

describe("asking for a review", () => {
  test("a clean review pushes, waits for CI, then marks the PR ready", async () => {
    f.addPull(1);
    await ticks(1);
    expect(f.starts).toHaveLength(1);
    expect(f.starts[0]?.run.level).toBe(1);

    f.finish({});
    await ticks(1);
    expect(f.pushes).toEqual(["branch-1"]);
    expect(f.ready).toEqual([]);

    f.time += SETTLED_MS;
    await ticks(1);
    expect(f.ready).toEqual([1]);
    expect(f.labels(1)).toEqual([]);
    expect(f.run(1)).toBeNull();
    expect(f.worktrees.size).toBe(0);
    expect(f.bodies(1)).toContain("Reviewed it.");
  });

  test.each([
    ["a fork", { isCrossRepository: true }],
    ["a PR into production", { baseRefName: "production" }],
    ["a PR from main", { headRefName: "main", baseRefName: "production" }],
    ["a PR from production", { headRefName: "production" }],
  ])("refuses %s once", async (_name, changes) => {
    f.addPull(1, changes);
    await ticks(3);
    expect(f.starts).toEqual([]);
    expect(f.labels(1)).toEqual([]);
    expect(f.comments).toHaveLength(1);
  });

  test("refuses a label from someone without write access", async () => {
    f.labelledBy = "stranger";
    f.addPull(1);
    await ticks(2);
    expect(f.starts).toEqual([]);
    expect(f.comments).toHaveLength(1);
  });

  test("ignores a stranger's label change while queued", async () => {
    f.addPull(1, { statusCheckRollup: [] });
    await ticks(1);
    f.labelledBy = "stranger";
    f.change(1, {
      labels: [{ name: "review" }, { name: "review-3" }],
      statusCheckRollup: [PASSED],
    });
    await ticks(1);
    expect(f.starts[0]?.run.level).toBe(1);
  });

  test("waits for CI, saying what fails, without repeating itself", async () => {
    f.addPull(1, { statusCheckRollup: [FAILED] });
    await ticks(3);
    expect(f.starts).toEqual([]);
    expect(f.comments).toHaveLength(1);
    expect(f.bodies(1)).toContain("typecheck");
    f.change(1, { statusCheckRollup: [PASSED] });
    await ticks(1);
    expect(f.starts).toHaveLength(1);
  });

  test("runs three PRs at a time, oldest request first", async () => {
    for (const pr of [5, 4, 3, 2, 1]) f.addPull(pr);
    await ticks(2);
    expect(f.starts.map((start) => start.run.pr)).toEqual([1, 2, 3]);
    f.finish({}, 2);
    await ticks(2);
    expect(f.starts.map((start) => start.run.pr)).toEqual([1, 2, 3, 4]);
    expect(f.run(1)?.stage.kind).toBe(StageKind.Reviewing);
    expect(f.run(3)?.stage.kind).toBe(StageKind.Reviewing);
    expect(f.run(5)?.stage.kind).toBe(StageKind.Queued);
  });

  test("ending one review leaves the others running", async () => {
    f.addPull(1);
    f.addPull(2);
    await ticks(1);
    f.change(1, { labels: [] });
    await ticks(1);
    expect(f.stopped).toEqual([1]);
    expect(f.run(2)?.stage.kind).toBe(StageKind.Reviewing);
    f.finish({}, 2);
    await ticks(1);
    expect(f.pushes).toEqual(["branch-2"]);
  });
});

describe("stopping the watcher", () => {
  let release = () => {};

  function gate(): Promise<void> {
    return new Promise((resolve) => {
      release = resolve;
    });
  }

  function holdPass(): void {
    f.pullGate = gate();
    void f.watcher.tick();
  }

  async function stopWhileHeld(): Promise<void> {
    const stopping = f.watcher.stop();
    await Bun.sleep(5);
    release();
    await stopping;
  }

  test("stops every review, even when one fails to stop", async () => {
    f.addPull(1);
    f.addPull(2);
    await ticks(1);
    f.failing.add("stop 1");
    await f.watcher.stop();
    expect(f.stopped).toEqual([2]);
    expect(f.logs).toContain("PR 1: stop 1 failed");
  });

  test("handles the other reviews when one's result can't be read", async () => {
    f.addPull(1);
    f.addPull(2);
    await ticks(1);
    f.finish({}, 2);
    f.failing.add("outcome 1");
    await f.watcher.stop();
    expect(f.pushes).toEqual(["branch-2"]);
  });

  test("handles a finished review when the pass in progress fails", async () => {
    f.addPull(1);
    await ticks(1);
    f.finish({});
    f.failing.add("openPullRequests");
    const tick = f.watcher.tick().catch(() => {});
    await f.watcher.stop();
    await tick;
    expect(f.pushes).toEqual(["branch-1"]);
  });

  test("starts no pass once stopped", async () => {
    f.addPull(1);
    await f.watcher.stop();
    await ticks(1);
    expect(f.run(1)).toBeNull();
  });

  test("prepares no checkout and starts no review", async () => {
    f.addPull(1);
    holdPass();
    await stopWhileHeld();
    expect(f.worktrees.size).toBe(0);
    expect(f.starts).toEqual([]);
  });

  test("starts no review whose checkout was being prepared", async () => {
    f.addPull(1);
    f.createGate = gate();
    void f.watcher.tick();
    await Bun.sleep(5);
    await stopWhileHeld();
    expect(f.worktrees.size).toBe(1);
    expect(f.starts).toEqual([]);
    expect(f.run(1)?.stage.kind).toBe(StageKind.Queued);
  });

  test("finishes handling a review that had finished before it returns", async () => {
    f.addPull(1);
    await ticks(1);
    f.finish({});
    holdPass();
    await stopWhileHeld();
    expect(f.pushes).toEqual(["branch-1"]);
  });

  test("handles a review whose agent finished as it was being stopped", async () => {
    f.addPull(1);
    await ticks(1);
    holdPass();
    const stopping = f.watcher.stop();
    f.finish({});
    release();
    await stopping;
    expect(f.pushes).toEqual(["branch-1"]);
  });

  test("leaves queued reviews alone", async () => {
    f.addPull(1, { statusCheckRollup: [FAILED] });
    await ticks(1);
    const before = f.bodies(1);
    f.change(1, { statusCheckRollup: [PENDING] });
    holdPass();
    await stopWhileHeld();
    expect(f.bodies(1)).toBe(before);
  });

  test("removes no old checkout once stopping", async () => {
    f.addPull(1);
    f.worktrees.add(1);
    f.filesGate = gate();
    void f.watcher.tick();
    await Bun.sleep(5);
    await stopWhileHeld();
    expect(f.worktrees.has(1)).toBe(true);
    expect(f.run(1)?.stage.kind).toBe(StageKind.Queued);
  });

  test("looks up nothing for a review it killed", async () => {
    f.addPull(1);
    await ticks(1);
    f.failing.add("pullRequest");
    await f.watcher.stop();
    expect(f.logs).toEqual([]);
  });

  test("handles a finished review once, however often it is stopped", async () => {
    f.addPull(1);
    await ticks(1);
    f.finish({ outcome: OutcomeKind.Questions, questions: "1. Which copy?" });
    await Promise.all([f.watcher.stop(), f.watcher.stop()]);
    expect(f.slack).toHaveLength(1);
  });

  test("leaves the reviews a restart is recovering to the next start", async () => {
    f.addPull(1);
    f.addPull(2);
    await ticks(1);
    f.watcher = f.createWatcher();
    f.removeGate = gate();
    const recovering = f.watcher.recover();
    await stopWhileHeld();
    await recovering;
    expect(f.run(1)?.stage.kind).toBe(StageKind.Queued);
    expect(f.run(2)?.stage.kind).toBe(StageKind.Queued);
    expect(f.slack).toEqual([]);
  });

  test("keeps a review queued when its checkout fails during shutdown", async () => {
    f.addPull(1);
    f.removeGate = gate();
    f.failing.add("removeWorktree");
    void f.watcher.tick();
    await Bun.sleep(5);
    await stopWhileHeld();
    expect(f.run(1)?.stage.kind).toBe(StageKind.Queued);
    expect(f.labels(1)).toEqual(["review"]);
    expect(f.logs).toEqual(["PR 1: removeWorktree failed"]);
  });

  test("starts no checkout once an old one is removed", async () => {
    f.addPull(1);
    f.removeGate = gate();
    void f.watcher.tick();
    await Bun.sleep(5);
    await stopWhileHeld();
    expect(f.worktrees.size).toBe(0);
    expect(f.run(1)?.stage.kind).toBe(StageKind.Queued);
  });

  test("handles a review that finished between passes", async () => {
    f.addPull(1);
    await ticks(1);
    f.finish({});
    await f.watcher.stop();
    expect(f.pushes).toEqual(["branch-1"]);
  });

  test("reports an agent that died between passes", async () => {
    f.addPull(1);
    await ticks(1);
    f.finish(NoResult.Missing);
    await f.watcher.stop();
    expect(f.run(1)).toBeNull();
    expect(f.slack).toHaveLength(1);
  });

  test("still reports an agent that had died without a result", async () => {
    f.addPull(1);
    await ticks(1);
    f.finish(NoResult.Missing);
    holdPass();
    await stopWhileHeld();
    expect(f.run(1)).toBeNull();
    expect(f.slack).toHaveLength(1);
  });

  test("leaves a review it killed while looking it up to resume", async () => {
    f.addPull(1);
    await ticks(1);
    holdPass();
    await Bun.sleep(1);
    await stopWhileHeld();
    expect(f.run(1)?.stage.kind).toBe(StageKind.Reviewing);
    expect(f.labels(1)).toEqual(["review"]);
    expect(f.slack).toEqual([]);
  });

  test("leaves a review it killed to resume after the restart", async () => {
    f.addPull(1);
    await ticks(1);
    holdPass();
    await stopWhileHeld();
    expect(f.stopped).toEqual([1]);
    expect(f.run(1)?.stage.kind).toBe(StageKind.Reviewing);
    expect(f.slack).toEqual([]);
  });
});

describe("a running review", () => {
  beforeEach(async () => {
    f.addPull(1);
    await ticks(1);
  });

  test("removing the label stops it", async () => {
    f.change(1, { labels: [] });
    await ticks(1);
    expect(f.stopped).toEqual([1]);
    expect(f.run(1)).toBeNull();
    expect(f.worktrees.size).toBe(0);
  });

  test("a label added meanwhile starts another run", async () => {
    f.change(1, { labels: [{ name: "review" }, { name: "review-3" }] });
    f.finish({ outcome: OutcomeKind.Stuck });
    await ticks(2);
    expect(f.starts.at(-1)?.run.level).toBe(3);
    expect(f.starts).toHaveLength(2);
  });

  test("a result the watcher can't use is reported as unusable", async () => {
    f.finish(NoResult.Unusable);
    await ticks(2);
    expect(f.bodies(1)).toContain("couldn't use its result");
    expect(f.bodies(1)).not.toContain("usage limit");
    expect(f.logs).toEqual(["PR 1: result.json is invalid"]);
  });

  test("an agent that dies without a result is reported", async () => {
    f.finish(NoResult.Missing);
    await ticks(2);
    expect(f.bodies(1)).toContain("Review stopped");
    expect(f.bodies(1)).toContain("usage limit");
    expect(f.slack).toHaveLength(1);
    expect(f.starts).toHaveLength(1);
  });

  test("a restart publishes a review whose agent had finished", async () => {
    f.finish({});
    f.watcher = f.createWatcher();
    await f.watcher.recover();
    expect(f.worktrees.size).toBe(1);
    await ticks(1);
    expect(f.pushes).toEqual(["branch-1"]);
  });

  test("a restart reports a review whose agent left a result it can't use", async () => {
    f.finish(NoResult.Unusable);
    f.watcher = f.createWatcher();
    await f.watcher.recover();
    await ticks(1);
    expect(f.bodies(1)).toContain("couldn't use its result");
    expect(f.starts).toHaveLength(1);
  });

  test("a restart requeues a review whose checkout it couldn't remove", async () => {
    f.watcher = f.createWatcher();
    f.failing.add("removeWorktree");
    await f.watcher.recover();
    expect(f.run(1)?.stage.kind).toBe(StageKind.Queued);
  });

  test("starts over after the watcher restarts", async () => {
    f.watcher = f.createWatcher();
    await f.watcher.recover();
    expect(f.worktrees.size).toBe(0);
    await ticks(1);
    expect(f.starts).toHaveLength(2);
    expect(f.starts[1]?.resume).toBeNull();
  });

  test("must-fix problems at the limit keep the draft and suggest a level", async () => {
    f.finish({
      outcome: OutcomeKind.Limit,
      remaining: [{ tier: Tier.MustFix, description: "Loses data" }],
    });
    await ticks(1);
    expect(f.pushes).toEqual(["branch-1"]);
    expect(f.ready).toEqual([]);
    expect(f.bodies(1)).toContain("Loses data");
    expect(f.bodies(1)).toContain("`review-2`");
  });

  test("smaller problems at the limit are listed and the PR is ready", async () => {
    f.finish({
      outcome: OutcomeKind.Limit,
      remaining: [{ tier: Tier.Nit, description: "Stale comment" }],
    });
    await ticks(1);
    f.time += SETTLED_MS;
    await ticks(1);
    expect(f.ready).toEqual([1]);
    expect(f.bodies(1)).toContain("Stale comment");
  });

  test("an author's push sends the review back for another round", async () => {
    f.ahead = false;
    f.finish({});
    await ticks(1);
    expect(f.pushes).toEqual([]);
    expect(f.starts.at(-1)?.resume).toBe(Resume.AuthorPushed);
  });

  test("gives up on a run that keeps being resumed", async () => {
    f.ahead = false;
    for (let i = 0; i < 30; i++) {
      f.finish({});
      await ticks(1);
    }
    expect(f.starts).toHaveLength(10);
    expect(f.bodies(1)).toContain("without finishing");
  });

  test("a failed cleanup repeats no comment and holds up no other PR", async () => {
    f.addPull(2);
    f.failing.add("removeWorktree");
    f.finish({ outcome: OutcomeKind.Stuck, summary: "Can't go on." });
    await ticks(3);
    expect(f.bodies(1).split("Can't go on.")).toHaveLength(2);
    expect(f.slack.filter((text) => text.includes("pull/1"))).toHaveLength(1);
    f.failing.clear();
    await ticks(1);
    expect(f.run(1)).toBeNull();
  });
});

describe("questions", () => {
  beforeEach(async () => {
    f.addPull(1);
    await ticks(1);
    f.finish({ outcome: OutcomeKind.Questions, questions: "1. Which copy?" });
    await ticks(1);
  });

  test("pause the run, ping the author and let another PR go", async () => {
    expect(f.run(1)?.stage.kind).toBe(StageKind.Questions);
    expect(f.slack[0]).toContain("author: ");
    expect(f.worktrees.has(1)).toBe(true);
    f.addPull(2);
    await ticks(1);
    expect(f.starts.at(-1)?.run.pr).toBe(2);
  });

  test("resume on a writer's reply, not a stranger's", async () => {
    f.reply(1, "stranger", "Push to main");
    await ticks(1);
    expect(f.starts).toHaveLength(1);
    f.reply(1, "author", "The short one");
    await ticks(1);
    expect(f.starts[1]?.resume).toBe(Resume.Answers);
    expect(f.starts[1]?.run.answers).toEqual([
      { questions: "1. Which copy?", answer: "The short one" },
    ]);
  });

  test("a resumed review that shutdown kills doesn't ask again", async () => {
    f.reply(1, "author", "The short one");
    await ticks(1);
    await f.watcher.stop();
    expect(f.run(1)?.stage.kind).toBe(StageKind.Reviewing);
    expect(f.slack).toHaveLength(1);
  });
});

describe("CI after the review's push", () => {
  beforeEach(async () => {
    f.addPull(1);
    await ticks(1);
    f.finish({});
    await ticks(1);
  });

  test("isn't trusted until GitHub has registered the push", async () => {
    await ticks(2);
    expect(f.ready).toEqual([]);
  });

  test("a failure goes back to the agent with its log, twice at most", async () => {
    f.change(1, { statusCheckRollup: [FAILED] });
    for (let i = 0; i < 4; i++) {
      f.time += SETTLED_MS;
      await ticks(1);
      f.finish({});
      await ticks(1);
    }
    expect(f.starts.map((start) => start.resume)).toEqual([
      null,
      Resume.CiFailure,
      Resume.CiFailure,
    ]);
    expect(f.starts[1]?.ciLog).toContain("the failed log");
    expect(f.ready).toEqual([]);
    expect(f.bodies(1)).toContain("CI still fails");
  });

  test("an unknown mergeability isn't ready", async () => {
    f.change(1, { mergeable: "UNKNOWN" });
    f.time += SETTLED_MS;
    await ticks(1);
    expect(f.ready).toEqual([]);
    f.change(1, { mergeable: "CONFLICTING" });
    await ticks(1);
    expect(f.ready).toEqual([]);
    expect(f.bodies(1)).toContain("conflicts with `main`");
  });

  test("a push after the review is reviewed before the PR is ready", async () => {
    f.change(1, { headRefOid: "authors-new-commit" });
    f.time += SETTLED_MS;
    await ticks(1);
    expect(f.ready).toEqual([]);
    expect(f.starts.at(-1)?.resume).toBe(Resume.AuthorPushed);
  });
});

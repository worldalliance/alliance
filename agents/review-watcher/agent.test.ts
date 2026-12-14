import { afterEach, beforeEach, expect, test } from "bun:test";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Result } from "../../common/src/result";
import { setEnv } from "../../common/src/set-env";
import {
  type Agents,
  createAgents,
  NoResult,
  type ResultProblem,
} from "./agent";
import { Level } from "./level";
import type { Outcome } from "./outcome";
import { Resume, type Run, StageKind } from "./run";

const run: Run = {
  pr: 7,
  branch: "some-branch",
  author: "author",
  labels: ["review"],
  requestedAt: "2026-12-10T00:00:00Z",
  level: Level.Standard,
  levelReason: "it changes 200 lines",
  stage: { kind: StageKind.Reviewing },
  statusCommentId: null,
  statusText: "",
  answers: [{ questions: "1. Which copy?", answer: "The short one" }],
  ciFixes: 0,
  agentStarts: 1,
};

function problem(result: Result<Outcome, ResultProblem>): NoResult | null {
  return result.ok ? null : result.error.kind;
}

let root: string;
let loopDir: string;
let savedToken: string | undefined;

function agentsRunning(script: string): Agents {
  const claude = path.join(root, "claude");
  writeFileSync(claude, `#!/bin/sh\n${script}\n`);
  chmodSync(claude, 0o755);
  return createAgents({
    repoRoot: path.join(root, "alliance"),
    logDir: path.join(root, "logs"),
    claude,
  });
}

async function until(condition: () => boolean): Promise<void> {
  const deadline = Date.now() + 4000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error("timed out");
    await Bun.sleep(20);
  }
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "review-watcher-agent-"));
  loopDir = path.join(root, "alliance-review-pr-7/.scratch/review-loop");
  mkdirSync(loopDir, { recursive: true });
  savedToken = process.env.GH_TOKEN;
  process.env.GH_TOKEN = "synthetic-token";
});

afterEach(() => {
  setEnv("GH_TOKEN", savedToken);
  rmSync(root, { recursive: true, force: true });
});

test("gives the agent its brief, without the GitHub token", async () => {
  const agents = agentsRunning(
    `cat > brief.md; echo "\${GH_TOKEN-unset}" > token`,
  );
  const agent = agents.start({ run, resume: Resume.CiFailure, ciLog: "boom" });
  await until(agent.finished);
  const dir = agents.worktree(7);
  const brief = readFileSync(path.join(dir, "brief.md"), "utf8");
  expect(brief).toContain("Level: 2");
  expect(brief).toContain("some-branch");
  expect(brief).toContain("The short one");
  expect(brief).toContain("ci-failure.log");
  expect(readFileSync(path.join(loopDir, "ci-failure.log"), "utf8")).toBe(
    "boom",
  );
  expect(readFileSync(path.join(dir, "token"), "utf8").trim()).toBe("unset");
});

test("clearing removes a result left by an earlier agent", async () => {
  writeFileSync(
    path.join(loopDir, "result.json"),
    JSON.stringify({
      outcome: "clean",
      summary: "Old.",
      remaining: [],
      questions: "",
    }),
  );
  const agents = agentsRunning("echo limit reached >&2; exit 1");
  agents.clearResult(7);
  const agent = agents.start({ run, resume: null, ciLog: null });
  await until(agent.finished);
  expect(problem(agents.outcome(7))).toBe(NoResult.Missing);
  expect(readFileSync(path.join(root, "logs/7.err"), "utf8")).toContain(
    "limit reached",
  );
});

test("preparing a checkout leaves the shared remote-tracking refs alone", async () => {
  const sh = async (cwd: string, command: string) => {
    const proc = Bun.spawn(["sh", "-c", command], { cwd, stderr: "pipe" });
    if ((await proc.exited) !== 0) {
      throw new Error(await new Response(proc.stderr).text());
    }
  };
  const git = "git -c user.name=t -c user.email=t@example.com";
  await sh(
    root,
    `git init -q --bare -b main origin.git && git clone -q origin.git seed && cd seed && ${git} commit -q --allow-empty -m one && git push -q origin main main:some-branch`,
  );
  await sh(root, "git clone -q origin.git alliance && mkdir alliance/scripts");
  const repo = path.join(root, "alliance");
  writeFileSync(
    path.join(repo, "scripts/new-worktree.sh"),
    `#!/bin/sh\necho "$@" > "${root}/args"\n`,
  );
  chmodSync(path.join(repo, "scripts/new-worktree.sh"), 0o755);
  await sh(
    path.join(root, "seed"),
    `${git} commit -q --allow-empty -m two && git push -q origin main && ${git} commit -q --allow-empty -m three && git push -q origin HEAD:some-branch`,
  );
  const tracking = () =>
    Bun.spawnSync(["git", "rev-parse", "origin/main", "origin/some-branch"], {
      cwd: repo,
    }).stdout.toString();
  const before = tracking();

  await agentsRunning("true").createWorktree(run);

  expect(tracking()).toBe(before);
  const tip = Bun.spawnSync(["git", "rev-parse", "HEAD"], {
    cwd: path.join(root, "seed"),
  }).stdout.toString();
  expect(readFileSync(path.join(root, "args"), "utf8")).toContain(tip.trim());
});

test("an unreadable result is unusable, not a throw", async () => {
  mkdirSync(path.join(loopDir, "result.json"));
  expect(problem(agentsRunning("true").outcome(7))).toBe(NoResult.Unusable);
});

test("a result in a directory it can't read is unusable, not missing", async () => {
  writeFileSync(
    path.join(loopDir, "result.json"),
    JSON.stringify({
      outcome: "clean",
      summary: "Reviewed.",
      remaining: [],
      questions: "",
    }),
  );
  chmodSync(loopDir, 0o000);
  try {
    expect(problem(agentsRunning("true").outcome(7))).toBe(NoResult.Unusable);
  } finally {
    chmodSync(loopDir, 0o755);
  }
});

test("a result with a tier the watcher doesn't know is unusable", async () => {
  writeFileSync(
    path.join(loopDir, "result.json"),
    JSON.stringify({
      outcome: "stuck",
      summary: "Ran out of rounds.",
      remaining: [{ tier: "unknown", description: "Untriaged findings" }],
      questions: "",
    }),
  );
  expect(problem(agentsRunning("true").outcome(7))).toBe(NoResult.Unusable);
});

test("stopping an agent stops the processes it started", async () => {
  const pidFile = path.join(root, "child-pid");
  const agents = agentsRunning(`sleep 60 & echo $! > "${pidFile}"; wait`);
  const agent = agents.start({ run, resume: null, ciLog: null });
  await until(
    () => existsSync(pidFile) && readFileSync(pidFile, "utf8") !== "",
  );
  const child = Number(readFileSync(pidFile, "utf8"));
  expect(alive(child)).toBe(true);
  await agent.stop();
  expect(agent.finished()).toBe(true);
  await until(() => !alive(child));
});

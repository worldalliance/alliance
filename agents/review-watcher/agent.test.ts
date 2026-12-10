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
import { setEnv } from "../../common/src/set-env";
import { type Agents, createAgents } from "./agent";
import { Level } from "./level";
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

test("a result left by an earlier agent doesn't count", async () => {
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
  const agent = agents.start({ run, resume: null, ciLog: null });
  await until(agent.finished);
  expect(agents.outcome(7).ok).toBe(false);
  expect(readFileSync(path.join(root, "logs/7.err"), "utf8")).toContain(
    "limit reached",
  );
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

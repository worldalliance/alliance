import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { R, type Result } from "../../common/src/result";
import { exec } from "./exec";
import { type Outcome, parseOutcome } from "./outcome";
import { Resume, type Run } from "./run";

const MAX_AGENT_MS = 12 * 60 * 60 * 1000;
const WORKTREE_TIMEOUT_MS = 15 * 60 * 1000;
const STOP_GRACE_MS = 15_000;

export type AgentStart = {
  run: Run;
  resume: Resume | null;
  ciLog: string | null;
};

export enum NoResult {
  Missing = "missing",
  /** result.json exists but couldn't be read or doesn't match the schema. */
  Unusable = "unusable",
}

export type ResultProblem = { kind: NoResult; detail: string };

export interface ActiveAgent {
  finished(): boolean;
  stop(): Promise<void>;
}

export interface Agents {
  createWorktree(run: Run): Promise<void>;
  removeWorktree(pr: number): Promise<void>;
  worktree(pr: number): string;
  head(pr: number): Promise<string>;
  isAhead(pr: number, branch: string): Promise<boolean>;
  /** Removes the last agent's result, so recovery can't mistake it for the next one's. */
  clearResult(pr: number): void;
  start(input: AgentStart): ActiveAgent;
  progress(pr: number): string | null;
  outcome(pr: number): Result<Outcome, ResultProblem>;
}

function worktreeName(pr: number): string {
  return `review-pr-${pr}`;
}

const RESUME_REASONS: Record<Resume, string> = {
  [Resume.Answers]:
    "Continue from state.md: the author answered the questions, below.",
  [Resume.CiFailure]:
    "Continue from state.md: CI failed after the loop's commits were pushed. The log is .scratch/review-loop/ci-failure.log.",
  [Resume.AuthorPushed]:
    "Continue from state.md: the author pushed after the last round, so origin's branch has commits no one has reviewed.",
};

export function agentPrompt(input: {
  skillDir: string;
  run: Run;
  resume: Resume | null;
}): string {
  const { skillDir, run, resume } = input;
  const answers = run.answers.map(
    ({ questions, answer }) =>
      `### Questions\n\n${questions}\n\n### Answer\n\n${answer}`,
  );
  return [
    `The review watcher started you. Read ${skillDir}/watcher-run.md and ${skillDir}/SKILL.md and follow them; use ${skillDir}/fixer-prompt.md for fixers.`,
    [
      `- PR: #${run.pr}`,
      `- Branch on origin: ${run.branch}`,
      `- Level: ${run.level}`,
      `- ${resume === null ? "Start the loop at round 1." : RESUME_REASONS[resume]}`,
    ].join("\n"),
    ...(answers.length > 0
      ? [`## Questions answered on the PR\n\n${answers.join("\n\n")}`]
      : []),
  ].join("\n\n");
}

/** `pid` and every process below it, whatever process group each is in. */
async function processTree(pid: number): Promise<number[]> {
  const table = await exec(["ps", "-axo", "pid=,ppid="], { cwd: "/" });
  const children = new Map<number, number[]>();
  for (const line of R.unwrap(table).trim().split("\n")) {
    const [child, parent] = line.trim().split(/\s+/).map(Number);
    if (child === undefined || parent === undefined) continue;
    children.set(parent, [...(children.get(parent) ?? []), child]);
  }
  const tree = [pid];
  for (const member of tree) tree.push(...(children.get(member) ?? []));
  return tree;
}

function signal(pids: number[], name: NodeJS.Signals): void {
  for (const pid of pids) {
    // A process that has already exited is what this wants.
    R.fromThrowable(() => process.kill(pid, name));
  }
}

export function createAgents(options: {
  repoRoot: string;
  /** Outside the worktree, which is gone by the time someone asks why a run failed. */
  logDir: string;
  claude?: string;
}): Agents {
  const { repoRoot, logDir } = options;
  const skillDir = path.join(repoRoot, "agents/skills/review-loop");
  const worktree = (pr: number) =>
    // Where scripts/new-worktree.sh puts it, whatever the main checkout is called.
    path.join(path.dirname(repoRoot), `alliance-${worktreeName(pr)}`);
  const loopDir = (pr: number) =>
    path.join(worktree(pr), ".scratch/review-loop");

  async function git(args: string[], cwd = repoRoot): Promise<string> {
    return R.unwrap(await exec(["git", ...args], { cwd })).trim();
  }

  return {
    worktree,

    async createWorktree(run) {
      // --refmap= leaves origin/* alone, so this never loses a ref-lock race to an agent's fetch.
      await git([
        "fetch",
        "-q",
        "--refmap=",
        "origin",
        `refs/heads/${run.branch}`,
      ]);
      const tip = await git(["rev-parse", "FETCH_HEAD"]);
      R.unwrap(
        await exec(
          ["scripts/new-worktree.sh", worktreeName(run.pr), "--from", tip],
          { cwd: repoRoot, timeoutMs: WORKTREE_TIMEOUT_MS },
        ),
      );
    },

    async removeWorktree(pr) {
      if (!existsSync(worktree(pr))) return;
      R.unwrap(
        await exec(["scripts/rm-worktree.sh", worktreeName(pr)], {
          cwd: repoRoot,
          timeoutMs: WORKTREE_TIMEOUT_MS,
        }),
      );
    },

    head: (pr) => git(["rev-parse", "HEAD"], worktree(pr)),

    async isAhead(pr, branch) {
      const dir = worktree(pr);
      await git(
        ["fetch", "-q", "--refmap=", "origin", `refs/heads/${branch}`],
        dir,
      );
      const isAncestor = await exec(
        ["git", "merge-base", "--is-ancestor", "FETCH_HEAD", "HEAD"],
        { cwd: dir },
      );
      return isAncestor.ok;
    },

    clearResult(pr) {
      for (const stale of ["result.json", "progress.txt"]) {
        rmSync(path.join(loopDir(pr), stale), { force: true });
      }
    },

    start({ run, resume, ciLog }) {
      const dir = loopDir(run.pr);
      mkdirSync(dir, { recursive: true });
      if (ciLog !== null) {
        writeFileSync(path.join(dir, "ci-failure.log"), ciLog);
      }
      mkdirSync(logDir, { recursive: true });
      const logFlags = resume === null ? "w" : "a";
      const log = openSync(path.join(logDir, `${run.pr}.jsonl`), logFlags);
      const errors = openSync(path.join(logDir, `${run.pr}.err`), logFlags);
      const {
        GH_TOKEN: _ghToken,
        GITHUB_TOKEN: _githubToken,
        ...env
      } = process.env;
      let done = false;
      const child = Bun.spawn(
        [
          options.claude ?? "claude",
          "--dangerously-skip-permissions",
          "-p",
          "--output-format=stream-json",
          "--verbose",
        ],
        {
          cwd: worktree(run.pr),
          env: {
            ...env,
            CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS: String(MAX_AGENT_MS),
          },
          stdin: new Blob([agentPrompt({ skillDir, run, resume })]),
          stdout: log,
          stderr: errors,
        },
      );
      async function stop(): Promise<void> {
        if (done) return;
        const tree = await processTree(child.pid);
        signal(tree, "SIGTERM");
        await Promise.race([child.exited, Bun.sleep(STOP_GRACE_MS)]);
        signal(tree, "SIGKILL");
        await child.exited;
      }
      const limit = setTimeout(() => void stop(), MAX_AGENT_MS);
      void child.exited.then(() => {
        done = true;
        closeSync(log);
        closeSync(errors);
        clearTimeout(limit);
      });
      return { finished: () => done, stop };
    },

    progress(pr) {
      const file = path.join(loopDir(pr), "progress.txt");
      return existsSync(file)
        ? (readFileSync(file, "utf8").trim().split("\n")[0] ?? null)
        : null;
    },

    outcome(pr) {
      const text = R.fromThrowable(
        () => readFileSync(path.join(loopDir(pr), "result.json"), "utf8"),
        (error) => error,
      );
      if (!text.ok) {
        const missing =
          text.error instanceof Error &&
          "code" in text.error &&
          text.error.code === "ENOENT";
        return R.failure(
          missing
            ? {
                kind: NoResult.Missing,
                detail: "the agent ended without a result",
              }
            : {
                kind: NoResult.Unusable,
                detail: `result.json can't be read: ${String(text.error)}`,
              },
        );
      }
      return R.mapError(parseOutcome(text.value), (detail) => ({
        kind: NoResult.Unusable,
        detail,
      }));
    },
  };
}

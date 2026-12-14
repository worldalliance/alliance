import { R, type Result } from "../../common/src/result";
import {
  type AgentStart,
  type Agents,
  NoResult,
  type ResultProblem,
} from "./agent";
import type { Check } from "./checks";
import type { Answer, GitHub, PullRequest } from "./github";
import type { Outcome } from "./outcome";
import { type Run, type RunStore, StageKind } from "./run";
import { Watcher } from "./watcher";

export const PASSED: Check = {
  __typename: "CheckRun",
  name: "typecheck",
  status: "COMPLETED",
  conclusion: "SUCCESS",
};
export const FAILED: Check = { ...PASSED, conclusion: "FAILURE" };
export const PENDING: Check = {
  __typename: "CheckRun",
  name: "typecheck",
  status: "IN_PROGRESS",
};

const HEAD = "head-after-review";

const DETAILS: Record<NoResult, string> = {
  [NoResult.Missing]: "the agent ended without a result",
  [NoResult.Unusable]: "result.json is invalid",
};

/** A watcher over in-memory GitHub, agents, Slack and store. */
export class Fixture {
  pulls = new Map<number, PullRequest>();
  labelledBy = "writer";
  writers = new Set(["writer", "author"]);
  comments: { id: number; pr: number; by: string; body: string }[] = [];
  slack: string[] = [];
  logs: string[] = [];
  starts: AgentStart[] = [];
  stopped: number[] = [];
  worktrees = new Set<number>();
  pushes: string[] = [];
  ready: number[] = [];
  runs = new Map<number, string>();
  ahead = true;
  time = 1_000_000;
  failing = new Set<string>();
  files = [{ path: "a.ts", lines: 10 }];
  /** Hold these calls until they settle, to stop the watcher mid-pass. */
  pullGate: Promise<void> = Promise.resolve();
  removeGate: Promise<void> = Promise.resolve();
  createGate: Promise<void> = Promise.resolve();
  filesGate: Promise<void> = Promise.resolve();
  private running = new Set<number>();
  private results = new Map<number, Result<Outcome, ResultProblem>>();

  watcher = this.createWatcher();

  addPull(number: number, changes: Partial<PullRequest> = {}): void {
    this.pulls.set(number, {
      number,
      url: `https://example.com/pull/${number}`,
      state: "OPEN",
      isDraft: true,
      isCrossRepository: false,
      mergeable: "MERGEABLE",
      baseRefName: "main",
      headRefName: `branch-${number}`,
      headRefOid: "head",
      author: { login: "author" },
      labels: [{ name: "review" }],
      statusCheckRollup: [PASSED],
      ...changes,
    });
  }

  change(number: number, changes: Partial<PullRequest>): void {
    this.pulls.set(number, { ...this.pull(number), ...changes });
  }

  labels(number: number): string[] {
    return this.pull(number).labels.map((label) => label.name);
  }

  run(number: number): Run | null {
    return this.store.list().find((run) => run.pr === number) ?? null;
  }

  bodies(number: number): string {
    return this.comments
      .filter((comment) => comment.pr === number)
      .map((comment) => comment.body)
      .join("\n---\n");
  }

  /** Finishes the agent for `pr`, or every running agent when it's omitted. */
  finish(outcome: Partial<Outcome> | NoResult, pr?: number): void {
    const result: Result<Outcome, ResultProblem> =
      typeof outcome === "string"
        ? R.failure({ kind: outcome, detail: DETAILS[outcome] })
        : R.success({
            outcome: "clean" as Outcome["outcome"],
            summary: "Reviewed it.",
            remaining: [],
            questions: "",
            ...outcome,
          });
    for (const finished of pr === undefined ? [...this.running] : [pr]) {
      this.running.delete(finished);
      this.results.set(finished, result);
    }
  }

  reply(pr: number, by: string, body: string): void {
    this.comments.push({ id: this.comments.length + 1, pr, by, body });
  }

  createWatcher(): Watcher {
    return new Watcher({
      github: this.github,
      agents: this.agents,
      slack: {
        notify: async (login, text) => {
          this.slack.push(`${login}: ${text}`);
          return R.success(undefined);
        },
      },
      store: this.store,
      log: (message) => this.logs.push(message),
      now: () => this.time,
    });
  }

  private pull(number: number): PullRequest {
    const pull = this.pulls.get(number);
    if (!pull) throw new Error(`no PR ${number}`);
    return pull;
  }

  private check(call: string): void {
    if (this.failing.has(call)) throw new Error(`${call} failed`);
  }

  private get store(): RunStore {
    return {
      list: () => [...this.runs.values()].map((run): Run => JSON.parse(run)),
      save: (run) => this.runs.set(run.pr, JSON.stringify(run)),
      remove: (pr) => this.runs.delete(pr),
    };
  }

  private get github(): GitHub {
    return {
      openPullRequests: async () => {
        this.check("openPullRequests");
        return [...this.pulls.values()]
          .filter((pull) => pull.state === "OPEN")
          .map((pull) => ({
            number: pull.number,
            labels: pull.labels.map((label) => label.name),
          }));
      },
      pullRequest: async (pr) => {
        await this.pullGate;
        this.check("pullRequest");
        return structuredClone(this.pull(pr));
      },
      labelRequest: async (pr) => ({
        by: this.labelledBy,
        at: `2026-12-10T00:00:${String(pr).padStart(2, "0")}Z`,
      }),
      canWrite: async (login) => this.writers.has(login),
      changedFiles: async () => {
        await this.filesGate;
        return this.files;
      },
      comment: async (pr, body) => {
        this.check("comment");
        this.reply(pr, "watcher", body);
        return this.comments.length;
      },
      editComment: async (id, body) => {
        const comment = this.comments.find((each) => each.id === id);
        if (comment) comment.body = body;
      },
      repliesAfter: async (pr, id): Promise<Answer[]> =>
        this.comments.filter(
          (each) => each.pr === pr && each.id > id && each.by !== "watcher",
        ),
      removeLabel: async (pr, label) => {
        const labels = this.pull(pr).labels.filter(
          ({ name }) => name !== label,
        );
        this.change(pr, { labels });
      },
      markReady: async (pr) => {
        this.ready.push(pr);
        this.change(pr, { isDraft: false });
      },
      failedLog: async () => "the failed log",
      push: async (_dir, branch) => {
        if (this.failing.has("push")) return R.failure(new Error("denied"));
        this.pushes.push(branch);
        const pull = [...this.pulls.values()].find(
          (each) => each.headRefName === branch,
        );
        if (pull) this.change(pull.number, { headRefOid: HEAD });
        return R.success(undefined);
      },
    };
  }

  private get agents(): Agents {
    return {
      createWorktree: async (run) => {
        this.check("createWorktree");
        await this.createGate;
        this.worktrees.add(run.pr);
      },
      removeWorktree: async (pr) => {
        await this.removeGate;
        this.check("removeWorktree");
        this.worktrees.delete(pr);
      },
      worktree: (pr) => `/worktrees/${pr}`,
      head: async () => HEAD,
      isAhead: async () => this.ahead,
      clearResult: (pr) => {
        if (this.run(pr)?.stage.kind === StageKind.Reviewing) {
          throw new Error(
            "cleared the result after saving the run as reviewing",
          );
        }
        this.results.delete(pr);
      },
      start: (input) => {
        this.starts.push(structuredClone(input));
        const { pr } = input.run;
        this.running.add(pr);
        return {
          finished: () => !this.running.has(pr),
          stop: async () => {
            // Staggered, so a lower PR's failed stop settles before a higher PR's stop does.
            await Bun.sleep(pr);
            this.check(`stop ${pr}`);
            this.stopped.push(pr);
            this.running.delete(pr);
          },
        };
      },
      progress: () => "Round 1: 2 reviews",
      outcome: (pr) => {
        this.check(`outcome ${pr}`);
        return (
          this.results.get(pr) ??
          R.failure({ kind: NoResult.Missing, detail: "no result" })
        );
      },
    };
  }
}

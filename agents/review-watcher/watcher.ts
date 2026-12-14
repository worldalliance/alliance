/* alliance/max-lines 550 -- one state machine: every method advances the same runs through their stages and shares the running agents, status comment and ending */
import { R } from "../../common/src/result";
import { type ActiveAgent, type Agents, NoResult } from "./agent";
import { ciOf, CiState } from "./checks";
import {
  mustFixRemainsComment,
  questionsComment,
  readyComment,
  reviewSummary,
  stoppedComment,
} from "./comments";
import type { GitHub, PullRequest } from "./github";
import { chooseLevel, Level, reviewLabels } from "./level";
import { type Outcome, OutcomeKind, Tier } from "./outcome";
import { type Ending, Resume, type Run, type RunStore, StageKind } from "./run";
import type { Slack } from "./slack";

const BASE_BRANCH = "main";
const NEVER_PUSHED_BRANCHES = new Set([BASE_BRANCH, "production"]);

/** GitHub can take this long to show a push's head and register its checks. */
const PUSH_SETTLE_MS = 90_000;

const MAX_CI_FIXES = 2;

const MAX_RUNNING_AGENTS = 3;

/** Whether a restart reruns a review whose agent left this, or leaves it for the next pass to report. */
const RERUN_AFTER_RESTART: Record<NoResult, boolean> = {
  [NoResult.Missing]: true,
  [NoResult.Unusable]: false,
};

const NO_RESULT_REASONS: Record<NoResult, string> = {
  [NoResult.Missing]:
    "The review agent stopped without a result, for example because of a usage limit or an expired login on the Mac mini.",
  [NoResult.Unusable]:
    "The review agent finished, but the watcher couldn't use its result, so none of its fixes were pushed. The watcher's log on the Mac mini says why.",
};

/** Stops a run that keeps being resumed, such as by an agent that never takes in the author's pushes. */
const MAX_AGENT_STARTS = 10;

const NEXT_LEVEL: Record<Level, Level> = {
  [Level.Light]: Level.Standard,
  [Level.Standard]: Level.Full,
  [Level.Full]: Level.Full,
};

type WatcherDeps = {
  github: GitHub;
  agents: Agents;
  slack: Slack;
  store: RunStore;
  log: (message: string) => void;
  now: () => number;
};

export class Watcher {
  private readonly active = new Map<number, ActiveAgent>();
  private stopping = false;
  private current: Promise<void> = Promise.resolve();
  private readonly interrupted = new Set<number>();
  private stopped: Promise<void> | null = null;

  constructor(private readonly deps: WatcherDeps) {}

  /**
   * Puts runs whose agent died with the last watcher back in the queue. Their
   * state may describe half-done steps, so they start over. A run whose agent
   * left a result, usable or not, stays for the next pass to handle.
   */
  async recover(): Promise<void> {
    this.current = this.requeueKilled();
    await this.current;
  }

  private async requeueKilled(): Promise<void> {
    for (const run of this.deps.store.list()) {
      if (run.stage.kind !== StageKind.Reviewing) continue;
      await this.guarded(run.pr, async () => {
        const result = this.deps.agents.outcome(run.pr);
        if (result.ok || !RERUN_AFTER_RESTART[result.error.kind]) return;
        this.deps.log(
          `PR ${run.pr}: restarting the review: ${result.error.detail}`,
        );
        // Saved first, since startIfReady() removes the checkout again if this fails.
        this.deps.store.save({
          ...run,
          stage: { kind: StageKind.Queued, resume: null },
        });
        await this.deps.agents.removeWorktree(run.pr);
      });
    }
  }

  /** One pass over every PR. Fails only when GitHub can't list them. */
  async tick(): Promise<void> {
    if (this.stopping) return;
    this.current = this.pass();
    await this.current;
  }

  /** Stops the agents, waits for the recovery or pass in progress, then handles any review whose agent finished first. */
  stop(): Promise<void> {
    this.stopped ??= this.shutdown();
    return this.stopped;
  }

  private async shutdown(): Promise<void> {
    this.stopping = true;
    const stops = [...this.active].map(async ([pr, agent]) => {
      if (agent.finished()) return;
      this.interrupted.add(pr);
      await this.guarded(pr, () => agent.stop());
    });
    await Promise.all(stops);
    // recover() and tick() report their own failures.
    await this.current.catch(() => {});
    for (const run of this.deps.store.list()) {
      if (run.stage.kind !== StageKind.Reviewing) continue;
      await this.guarded(run.pr, () => this.advance(run));
    }
  }

  /** An agent stop() killed leaves no result; recover() restarts its review. */
  private wasKilled(pr: number): boolean {
    return this.interrupted.has(pr) && !this.deps.agents.outcome(pr).ok;
  }

  private async pass(): Promise<void> {
    const labelled = (await this.deps.github.openPullRequests()).filter(
      ({ labels }) => reviewLabels(labels).length > 0,
    );
    const runs = this.deps.store.list();

    for (const run of runs) {
      await this.guarded(run.pr, () => this.advance(run));
    }
    // A run that just ended still has its old labels in `labelled`.
    const known = new Set(runs.map((run) => run.pr));
    for (const { number } of labelled) {
      if (!known.has(number)) {
        await this.guarded(number, () => this.admit(number));
      }
    }
    await this.startNext();
  }

  /** One PR's failure is logged and retried next pass, leaving the others alone. */
  private async guarded(pr: number, step: () => Promise<void>): Promise<void> {
    const result = await R.fromPromiseFn(step);
    if (!result.ok) this.deps.log(`PR ${pr}: ${result.error.message}`);
  }

  private async admit(pr: number): Promise<void> {
    const { github, store } = this.deps;
    const pull = await github.pullRequest(pr);
    const labels = reviewLabels(pull.labels.map((label) => label.name));
    if (labels.length === 0) return;
    const request = await github.labelRequest(pr, labels);
    const refusal = await this.refusal(pull, request?.by ?? null);
    if (refusal !== null) {
      for (const label of labels) await github.removeLabel(pr, label);
      await github.comment(pr, stoppedComment(refusal));
      return;
    }
    const run: Run = {
      pr,
      branch: pull.headRefName,
      author: pull.author.login,
      labels,
      requestedAt: request?.at ?? new Date(this.deps.now()).toISOString(),
      level: null,
      levelReason: "",
      stage: { kind: StageKind.Queued, resume: null },
      statusCommentId: null,
      statusText: "",
      answers: [],
      ciFixes: 0,
      agentStarts: 0,
    };
    store.save(run);
    await this.status(run, "Queued.");
  }

  private async refusal(
    pull: PullRequest,
    labelledBy: string | null,
  ): Promise<string | null> {
    if (pull.isCrossRepository) {
      return "Reviews don't run on PRs from forks.";
    }
    if (
      pull.baseRefName !== BASE_BRANCH ||
      NEVER_PUSHED_BRANCHES.has(pull.headRefName)
    ) {
      return `Reviews run only on PRs from a working branch into \`${BASE_BRANCH}\`.`;
    }
    if (labelledBy === null || !(await this.deps.github.canWrite(labelledBy))) {
      return "Only someone with write access can ask for a review.";
    }
    return null;
  }

  private async advance(run: Run): Promise<void> {
    const { github, agents } = this.deps;
    if (run.stage.kind === StageKind.Reviewing && this.wasKilled(run.pr))
      return;
    if (run.stage.kind === StageKind.Ending) {
      await this.finishEnding(run, run.stage);
      return;
    }
    const pull = await github.pullRequest(run.pr);
    if (pull.state !== "OPEN") {
      await this.end(run, {
        status: "Ended, because the PR is no longer open.",
      });
      return;
    }
    const names = pull.labels.map((label) => label.name);
    if (!run.labels.some((label) => names.includes(label))) {
      await this.end(run, {
        status: "Cancelled, because the review label was removed.",
      });
      return;
    }
    switch (run.stage.kind) {
      case StageKind.Queued:
        return;
      case StageKind.Reviewing: {
        if (this.active.get(run.pr)?.finished() === false) {
          const progress = agents.progress(run.pr);
          await this.status(run, `Reviewing. ${progress ?? ""}`.trim());
          return;
        }
        // stop() may have killed it while the PR was being looked up.
        if (this.wasKilled(run.pr)) return;
        await this.finishAgent(run);
        return;
      }
      case StageKind.Questions:
        await this.readAnswers(run, run.stage);
        return;
      case StageKind.FinalCi:
        await this.checkFinalCi(run, run.stage, pull);
        return;
      default:
        run.stage satisfies never;
    }
  }

  private async startNext(): Promise<void> {
    for (const [pr, agent] of this.active) {
      if (agent.finished()) this.active.delete(pr);
    }
    const queued = this.deps.store
      .list()
      .filter((run) => run.stage.kind === StageKind.Queued)
      .sort((a, b) => a.requestedAt.localeCompare(b.requestedAt));
    for (const run of queued) {
      if (this.stopping || this.active.size >= MAX_RUNNING_AGENTS) return;
      await this.guarded(run.pr, () => this.startIfReady(run));
    }
  }

  private async startIfReady(run: Run): Promise<void> {
    if (run.stage.kind !== StageKind.Queued) return;
    const { github, agents } = this.deps;
    const { resume } = run.stage;
    if (resume !== null) {
      await this.startAgent(run, resume);
      return;
    }

    const pull = await github.pullRequest(run.pr);
    if (pull.mergeable === "CONFLICTING") {
      await this.status(
        run,
        `Waiting: the branch conflicts with \`${BASE_BRANCH}\`. The review starts once that is resolved and CI passes.`,
      );
      return;
    }
    const ci = ciOf(pull.statusCheckRollup);
    if (ci.state !== CiState.Passed) {
      const why =
        ci.state === CiState.Failed
          ? `Waiting for the author to fix CI: ${ci.failures.map((failure) => failure.name).join(", ")}.`
          : "Waiting for CI to finish.";
      await this.status(run, why);
      return;
    }

    // GitHub works out mergeability after it is first asked, so a later pass knows.
    if (pull.mergeable === "UNKNOWN") return;

    const labels = await this.trustedLabels(run, pull);
    const choice = chooseLevel(labels, await github.changedFiles(run.pr));
    const sized: Run = {
      ...run,
      labels,
      level: choice.level,
      levelReason: choice.reason,
    };
    // The run stays queued, so the next start prepares its checkout.
    if (this.stopping) return;
    const prepared = await R.fromPromiseFn(async () => {
      await agents.removeWorktree(run.pr);
      if (!this.stopping) await agents.createWorktree(sized);
    });
    if (!prepared.ok) this.deps.log(`PR ${run.pr}: ${prepared.error.message}`);
    if (this.stopping) return;
    if (!prepared.ok) {
      await this.fail(sized, "The Mac mini couldn't prepare a checkout.");
      return;
    }
    await this.startAgent(sized, null);
  }

  /** The PR's review labels, or only those already admitted when someone without write access changed them since. */
  private async trustedLabels(run: Run, pull: PullRequest): Promise<string[]> {
    const { github } = this.deps;
    const current = reviewLabels(pull.labels.map((label) => label.name));
    if (current.every((label) => run.labels.includes(label))) return current;
    const request = await github.labelRequest(run.pr, current);
    return request !== null && (await github.canWrite(request.by))
      ? current
      : run.labels;
  }

  private async startAgent(run: Run, resume: Resume | null): Promise<void> {
    const { github, agents, store } = this.deps;
    if (run.agentStarts >= MAX_AGENT_STARTS) {
      await this.fail(
        run,
        `The review was resumed ${MAX_AGENT_STARTS} times without finishing.`,
      );
      return;
    }
    let ciLog: string | null = null;
    if (resume === Resume.CiFailure) {
      const ci = ciOf((await github.pullRequest(run.pr)).statusCheckRollup);
      const failures = ci.state === CiState.Failed ? ci.failures : [];
      const logs: string[] = [];
      for (const { name, url } of failures) {
        logs.push(`=== ${name}\n${await github.failedLog(url)}`);
      }
      ciLog = logs.join("\n\n");
    }
    // No await between this check and the spawn, so stop() can't miss an agent.
    if (this.stopping) return;
    const reviewing: Run = {
      ...run,
      agentStarts: run.agentStarts + 1,
      stage: { kind: StageKind.Reviewing },
    };
    agents.clearResult(run.pr);
    store.save(reviewing);
    this.active.set(run.pr, agents.start({ run: reviewing, resume, ciLog }));
    await this.status(reviewing, "Reviewing.");
  }

  private async finishAgent(run: Run): Promise<void> {
    const { agents, log } = this.deps;
    const result = agents.outcome(run.pr);
    if (!result.ok) {
      log(`PR ${run.pr}: ${result.error.detail}`);
      await this.fail(run, NO_RESULT_REASONS[result.error.kind]);
      return;
    }
    const outcome = result.value;
    switch (outcome.outcome) {
      case OutcomeKind.Clean:
      case OutcomeKind.Limit:
        await this.publish(run, outcome);
        return;
      case OutcomeKind.Questions:
        await this.ask(run, outcome.questions);
        return;
      case OutcomeKind.Conflict:
      case OutcomeKind.CiNotOurs:
      case OutcomeKind.Stuck:
        await this.fail(run, reviewSummary(outcome));
        return;
      default:
        outcome.outcome satisfies never;
    }
  }

  private async publish(run: Run, outcome: Outcome): Promise<void> {
    const { github, agents, store, now } = this.deps;
    if (!(await agents.isAhead(run.pr, run.branch))) {
      await this.requeue(run, Resume.AuthorPushed);
      return;
    }
    const pushed = await github.push(agents.worktree(run.pr), run.branch);
    if (!pushed.ok) {
      this.deps.log(`PR ${run.pr}: ${pushed.error.message}`);
      await this.fail(run, "The review's fixes couldn't be pushed.");
      return;
    }
    if (outcome.remaining.some(({ tier }) => tier === Tier.MustFix)) {
      const next = NEXT_LEVEL[run.level ?? Level.Standard];
      await this.end(run, {
        status: "Finished. Must-fix problems remain.",
        comment: mustFixRemainsComment(outcome, next),
      });
      return;
    }
    const waiting: Run = {
      ...run,
      stage: {
        kind: StageKind.FinalCi,
        summary: reviewSummary(outcome),
        sha: await agents.head(run.pr),
        pushedAt: now(),
      },
    };
    store.save(waiting);
    await this.status(waiting, "Reviewed. Waiting for CI.");
  }

  private async ask(run: Run, questions: string): Promise<void> {
    const { github, store } = this.deps;
    const commentId = await github.comment(run.pr, questionsComment(questions));
    const paused: Run = {
      ...run,
      stage: { kind: StageKind.Questions, commentId, questions },
    };
    store.save(paused);
    await this.status(paused, "Paused until the questions are answered.");
    await this.notify(run, "the review has questions for you");
  }

  private async readAnswers(
    run: Run,
    stage: { commentId: number; questions: string },
  ): Promise<void> {
    const { github, store } = this.deps;
    const answers: string[] = [];
    for (const reply of await github.repliesAfter(run.pr, stage.commentId)) {
      if (await github.canWrite(reply.by)) answers.push(reply.body);
    }
    if (answers.length === 0) return;
    const answered: Run = {
      ...run,
      stage: { kind: StageKind.Queued, resume: Resume.Answers },
      answers: [
        ...run.answers,
        { questions: stage.questions, answer: answers.join("\n\n") },
      ],
    };
    store.save(answered);
    await this.status(answered, "Answered. Queued to continue.");
  }

  private async checkFinalCi(
    run: Run,
    stage: { summary: string; sha: string; pushedAt: number },
    pull: PullRequest,
  ): Promise<void> {
    if (this.deps.now() - stage.pushedAt < PUSH_SETTLE_MS) return;
    if (pull.headRefOid !== stage.sha) {
      await this.requeue(run, Resume.AuthorPushed);
      return;
    }
    if (pull.mergeable === "CONFLICTING") {
      await this.fail(
        run,
        `The review is done, but the branch now conflicts with \`${BASE_BRANCH}\`.\n\n${stage.summary}`,
      );
      return;
    }
    if (pull.mergeable === "UNKNOWN") return;
    const ci = ciOf(pull.statusCheckRollup);
    switch (ci.state) {
      case CiState.Pending:
        return;
      case CiState.Failed:
        if (run.ciFixes >= MAX_CI_FIXES) {
          await this.fail(
            run,
            `The review is done, but CI still fails after ${MAX_CI_FIXES} attempts to fix it.\n\n${stage.summary}`,
          );
          return;
        }
        await this.requeue(
          { ...run, ciFixes: run.ciFixes + 1 },
          Resume.CiFailure,
        );
        return;
      case CiState.Passed:
        if (pull.isDraft) await this.deps.github.markReady(run.pr);
        await this.end(run, {
          status: "Finished. Ready for review.",
          comment: readyComment(stage.summary),
        });
        return;
      default:
        ci satisfies never;
    }
  }

  private async requeue(run: Run, resume: Resume): Promise<void> {
    const queued: Run = { ...run, stage: { kind: StageKind.Queued, resume } };
    this.deps.store.save(queued);
    const why: Record<Resume, string> = {
      [Resume.Answers]: "Answered.",
      [Resume.CiFailure]: "CI failed after the review's fixes.",
      [Resume.AuthorPushed]: "The author pushed new commits.",
    };
    await this.status(queued, `${why[resume]} Queued to continue.`);
  }

  private async fail(run: Run, reason: string): Promise<void> {
    await this.end(run, {
      status: "Stopped.",
      comment: stoppedComment(reason),
      slack: "the review stopped before finishing",
    });
  }

  private async end(
    run: Run,
    ending: { status: string; comment?: string; slack?: string },
  ): Promise<void> {
    await this.active.get(run.pr)?.stop();
    this.active.delete(run.pr);
    const stage: Ending = {
      kind: StageKind.Ending,
      status: ending.status,
      comment: ending.comment ?? null,
      slack: ending.slack ?? null,
    };
    const ended: Run = { ...run, stage };
    this.deps.store.save(ended);
    await this.finishEnding(ended, stage);
  }

  /** Removes only the labels that asked for this run, so one added since starts another. */
  private async finishEnding(run: Run, stage: Ending): Promise<void> {
    const { github, agents, store } = this.deps;
    const pull = await github.pullRequest(run.pr);
    for (const { name } of pull.labels) {
      if (run.labels.includes(name)) await github.removeLabel(run.pr, name);
    }
    if (stage.comment !== null) {
      await github.comment(run.pr, stage.comment);
      stage.comment = null;
      store.save(run);
    }
    if (stage.slack !== null) {
      await this.notify(run, stage.slack);
      stage.slack = null;
      store.save(run);
    }
    await this.status(run, stage.status);
    await agents.removeWorktree(run.pr);
    store.remove(run.pr);
  }

  private async notify(run: Run, what: string): Promise<void> {
    const { slack, github, log } = this.deps;
    const { url } = await github.pullRequest(run.pr);
    const sent = await slack.notify(run.author, `${what}: ${url}`);
    if (!sent.ok) log(`PR ${run.pr}: ${sent.error.message}`);
  }

  private async status(run: Run, text: string): Promise<void> {
    const level =
      run.level === null
        ? ""
        : ` Level ${run.level}, because ${run.levelReason}.`;
    const body = `**Review:** ${text}${level}`;
    if (body === run.statusText) return;
    const { github, store } = this.deps;
    if (run.statusCommentId === null) {
      run.statusCommentId = await github.comment(run.pr, body);
    } else {
      await github.editComment(run.statusCommentId, body);
    }
    run.statusText = body;
    store.save(run);
  }
}

import { z } from "zod";
import { R, type Result } from "../../common/src/result";
import { checkSchema } from "./checks";
import { exec } from "./exec";
import type { ChangedFile } from "./level";

export const REPOSITORY = "worldalliance/alliance";
const REMOTE_URL = `https://github.com/${REPOSITORY}.git`;

/** Marks the watcher's own comments, which come from a person's account and would otherwise read as that person's answers. */
const COMMENT_MARKER = "<!-- alliance-review-watcher -->";

const pullRequestSchema = z.object({
  number: z.number(),
  url: z.string(),
  state: z.enum(["OPEN", "CLOSED", "MERGED"]),
  isDraft: z.boolean(),
  isCrossRepository: z.boolean(),
  mergeable: z.enum(["MERGEABLE", "CONFLICTING", "UNKNOWN"]),
  baseRefName: z.string(),
  headRefName: z.string(),
  headRefOid: z.string(),
  author: z.object({ login: z.string() }),
  labels: z.array(z.object({ name: z.string() })),
  statusCheckRollup: z.array(checkSchema),
});

export type PullRequest = z.infer<typeof pullRequestSchema>;

const labelledSchema = z.array(
  pullRequestSchema.pick({ number: true, labels: true }),
);

const eventSchema = z.object({
  event: z.string(),
  created_at: z.string(),
  actor: z.object({ login: z.string() }).nullish(),
  label: z.object({ name: z.string() }).nullish(),
});

const fileSchema = z.object({
  filename: z.string(),
  changes: z.number(),
});

const commentSchema = z.object({
  id: z.number(),
  body: z.string().nullish(),
  user: z.object({ login: z.string() }).nullish(),
});

export type LabelRequest = { by: string; at: string };

export type Answer = { by: string; body: string };

export interface GitHub {
  openPullRequests(): Promise<{ number: number; labels: string[] }[]>;
  pullRequest(pr: number): Promise<PullRequest>;
  /** Who last added any of `labels`, and when. */
  labelRequest(pr: number, labels: string[]): Promise<LabelRequest | null>;
  canWrite(login: string): Promise<boolean>;
  changedFiles(pr: number): Promise<ChangedFile[]>;
  comment(pr: number, body: string): Promise<number>;
  editComment(commentId: number, body: string): Promise<void>;
  /** Comments people wrote after `commentId`, oldest first. */
  repliesAfter(pr: number, commentId: number): Promise<Answer[]>;
  removeLabel(pr: number, label: string): Promise<void>;
  markReady(pr: number): Promise<void>;
  failedLog(checkUrl: string): Promise<string>;
  /** Pushes `dir`'s HEAD without force, so it fails when the branch has moved. */
  push(dir: string, branch: string): Promise<Result<void, Error>>;
}

type GitHubOptions = {
  token: string;
  cwd: string;
  /** Strings that must never reach a public comment. */
  secrets: string[];
};

export function createGitHub(options: GitHubOptions): GitHub {
  const env = { ...process.env, GH_TOKEN: options.token };

  async function gh(args: string[], stdin?: string): Promise<string> {
    return R.unwrap(
      await exec(["gh", ...args], { cwd: options.cwd, env, stdin }),
    );
  }

  async function api(path: string, args: string[] = [], stdin?: string) {
    return gh(["api", `repos/${REPOSITORY}/${path}`, ...args], stdin);
  }

  async function apiList<T>(path: string, item: z.ZodType<T>): Promise<T[]> {
    const pages = await api(path, ["--paginate", "--slurp"]);
    return z.array(z.array(item)).parse(JSON.parse(pages)).flat();
  }

  function commentPayload(body: string): string {
    const redacted = options.secrets.reduce(
      (text, secret) => text.replaceAll(secret, "[redacted]"),
      body,
    );
    return JSON.stringify({ body: `${redacted}\n\n${COMMENT_MARKER}` });
  }

  return {
    async openPullRequests() {
      const json = await gh([
        "pr",
        "list",
        "--repo",
        REPOSITORY,
        "--state",
        "open",
        "--limit",
        "500",
        "--json",
        "number,labels",
      ]);
      return labelledSchema.parse(JSON.parse(json)).map((pr) => ({
        number: pr.number,
        labels: pr.labels.map((label) => label.name),
      }));
    },

    async pullRequest(pr) {
      const json = await gh([
        "pr",
        "view",
        String(pr),
        "--repo",
        REPOSITORY,
        "--json",
        Object.keys(pullRequestSchema.shape).join(","),
      ]);
      return pullRequestSchema.parse(JSON.parse(json));
    },

    async labelRequest(pr, labels) {
      const events = await apiList(`issues/${pr}/events`, eventSchema);
      const last = events.findLast(
        (event) =>
          event.event === "labeled" &&
          event.label != null &&
          labels.includes(event.label.name),
      );
      return last?.actor ? { by: last.actor.login, at: last.created_at } : null;
    },

    async canWrite(login) {
      const permission = await exec(
        [
          "gh",
          "api",
          `repos/${REPOSITORY}/collaborators/${encodeURIComponent(login)}/permission`,
          "--jq",
          ".permission",
        ],
        { cwd: options.cwd, env },
      );
      // GitHub answers 404 for a login that isn't a person, such as an app's.
      if (!permission.ok && permission.error.message.includes("HTTP 404")) {
        return false;
      }
      return ["admin", "write"].includes(R.unwrap(permission).trim());
    },

    async changedFiles(pr) {
      const files = await apiList(`pulls/${pr}/files`, fileSchema);
      return files.map((file) => ({
        path: file.filename,
        lines: file.changes,
      }));
    },

    async comment(pr, body) {
      const json = await api(
        `issues/${pr}/comments`,
        ["--input", "-"],
        commentPayload(body),
      );
      return commentSchema.parse(JSON.parse(json)).id;
    },

    async editComment(commentId, body) {
      await api(
        `issues/comments/${commentId}`,
        ["--method", "PATCH", "--input", "-"],
        commentPayload(body),
      );
    },

    async repliesAfter(pr, commentId) {
      const comments = await apiList(`issues/${pr}/comments`, commentSchema);
      return comments
        .filter((comment) => comment.id > commentId)
        .flatMap((comment) =>
          comment.user && comment.body && !comment.body.includes(COMMENT_MARKER)
            ? [{ by: comment.user.login, body: comment.body }]
            : [],
        );
    },

    async removeLabel(pr, label) {
      await api(`issues/${pr}/labels/${encodeURIComponent(label)}`, [
        "--method",
        "DELETE",
      ]);
    },

    async markReady(pr) {
      await gh(["pr", "ready", String(pr), "--repo", REPOSITORY]);
    },

    async failedLog(checkUrl) {
      const run = /\/actions\/runs\/(\d+)/.exec(checkUrl)?.[1];
      if (!run) return `No GitHub Actions log. The check is at ${checkUrl}`;
      return gh(["run", "view", run, "--repo", REPOSITORY, "--log-failed"]);
    },

    async push(dir, branch) {
      const pushed = await exec(
        [
          "git",
          // An agent worked in this checkout with permissions skipped, and a
          // hook it left behind would run with the token.
          "-c",
          "core.hooksPath=/dev/null",
          // The empty helper drops the machine's own, so only this token is used.
          "-c",
          "credential.helper=",
          "-c",
          "credential.helper=!gh auth git-credential",
          "push",
          REMOTE_URL,
          `HEAD:refs/heads/${branch}`,
        ],
        { cwd: dir, env: { ...env, GIT_TERMINAL_PROMPT: "0" } },
      );
      return R.map(pushed, () => undefined);
    },
  };
}

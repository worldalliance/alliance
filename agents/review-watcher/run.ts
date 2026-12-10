import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { z } from "zod";
import { Level } from "./level";

export enum StageKind {
  Queued = "queued",
  Reviewing = "reviewing",
  Questions = "questions",
  FinalCi = "final-ci",
  Ending = "ending",
}

export enum Resume {
  Answers = "answers",
  CiFailure = "ci-failure",
  AuthorPushed = "author-pushed",
}

const stageSchema = z.discriminatedUnion("kind", [
  /** `resume` is null until the run's first agent starts, and then says why another one is needed in the same worktree. */
  z.object({
    kind: z.literal(StageKind.Queued),
    resume: z.enum(Resume).nullable(),
  }),
  z.object({ kind: z.literal(StageKind.Reviewing) }),
  z.object({
    kind: z.literal(StageKind.Questions),
    commentId: z.number(),
    questions: z.string(),
  }),
  z.object({
    kind: z.literal(StageKind.FinalCi),
    summary: z.string(),
    sha: z.string(),
    pushedAt: z.number(),
  }),
  /** What is left to do, saved first so a failed step's retry repeats no comment. */
  z.object({
    kind: z.literal(StageKind.Ending),
    status: z.string(),
    comment: z.string().nullable(),
    slack: z.string().nullable(),
  }),
]);

export type Ending = Extract<
  z.infer<typeof stageSchema>,
  { kind: StageKind.Ending }
>;

const runSchema = z.object({
  pr: z.number(),
  branch: z.string(),
  author: z.string(),
  /** The labels that asked for this run. One added later asks for another. */
  labels: z.array(z.string()),
  requestedAt: z.string(),
  level: z.enum(Level).nullable(),
  levelReason: z.string(),
  stage: stageSchema,
  statusCommentId: z.number().nullable(),
  statusText: z.string(),
  answers: z.array(z.object({ questions: z.string(), answer: z.string() })),
  ciFixes: z.number(),
  agentStarts: z.number(),
});

export type Run = z.infer<typeof runSchema>;

export interface RunStore {
  list(): Run[];
  save(run: Run): void;
  remove(pr: number): void;
}

/** One JSON file per PR, so a restarted watcher picks up where it was. */
export function createRunStore(dir: string): RunStore {
  mkdirSync(dir, { recursive: true });
  const fileFor = (pr: number) => path.join(dir, `${pr}.json`);
  return {
    list: () =>
      readdirSync(dir)
        .filter((name) => name.endsWith(".json"))
        .map((name) =>
          runSchema.parse(
            JSON.parse(readFileSync(path.join(dir, name), "utf8")),
          ),
        ),
    save(run) {
      const partial = `${fileFor(run.pr)}.partial`;
      writeFileSync(partial, JSON.stringify(run, null, 2));
      renameSync(partial, fileFor(run.pr));
    },
    remove(pr) {
      if (existsSync(fileFor(pr))) rmSync(fileFor(pr));
    },
  };
}

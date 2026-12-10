import { z } from "zod";
import { R, type Result } from "../../common/src/result";

export enum OutcomeKind {
  Clean = "clean",
  Limit = "limit",
  Questions = "questions",
  Conflict = "conflict",
  CiNotOurs = "ci-not-ours",
  Stuck = "stuck",
}

export enum Tier {
  MustFix = "must-fix",
  ShouldFix = "should-fix",
  Nit = "nit",
}

const outcomeSchema = z
  .object({
    outcome: z.enum(OutcomeKind),
    summary: z.string().trim().min(1),
    remaining: z.array(
      z.object({ tier: z.enum(Tier), description: z.string().trim().min(1) }),
    ),
    questions: z.string().trim(),
  })
  .refine(
    ({ outcome, questions }) =>
      outcome !== OutcomeKind.Questions || questions !== "",
    "a questions outcome needs questions",
  )
  .refine(
    ({ outcome, remaining }) =>
      outcome !== OutcomeKind.Clean || remaining.length === 0,
    "a clean outcome can have nothing remaining",
  );

export type Outcome = z.infer<typeof outcomeSchema>;

/** Parses the `result.json` described in `agents/skills/review-loop/watcher-run.md`. */
export function parseOutcome(text: string): Result<Outcome, string> {
  const json = R.fromThrowable((): unknown => JSON.parse(text));
  if (!json.ok) return R.failure("result.json is not JSON");
  const parsed = outcomeSchema.safeParse(json.value);
  return parsed.success
    ? R.success(parsed.data)
    : R.failure(`result.json is invalid: ${z.prettifyError(parsed.error)}`);
}

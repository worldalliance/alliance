import { z } from "zod";

/** One entry of `gh pr view --json statusCheckRollup`: a check run or a commit status. */
export const checkSchema = z.union([
  z.object({
    __typename: z.literal("CheckRun"),
    name: z.string(),
    status: z.string(),
    conclusion: z.string().nullish(),
    detailsUrl: z.string().nullish(),
  }),
  z.object({
    __typename: z.literal("StatusContext"),
    context: z.string(),
    state: z.string(),
    targetUrl: z.string().nullish(),
  }),
]);

export type Check = z.infer<typeof checkSchema>;

export enum CiState {
  Passed = "passed",
  Pending = "pending",
  Failed = "failed",
}

export type Ci =
  | { state: CiState.Passed | CiState.Pending }
  | { state: CiState.Failed; failures: { name: string; url: string }[] };

const PASSING = new Set(["SUCCESS", "NEUTRAL", "SKIPPED"]);

function stateOf(check: Check): CiState {
  if (check.__typename === "CheckRun") {
    if (check.status !== "COMPLETED") return CiState.Pending;
    return PASSING.has(check.conclusion ?? "")
      ? CiState.Passed
      : CiState.Failed;
  }
  if (check.state === "PENDING" || check.state === "EXPECTED") {
    return CiState.Pending;
  }
  return PASSING.has(check.state) ? CiState.Passed : CiState.Failed;
}

/** A PR with no checks yet is pending: CI registers them some time after a push. */
export function ciOf(checks: Check[]): Ci {
  const states = checks.map(stateOf);
  if (checks.length === 0 || states.includes(CiState.Pending)) {
    return { state: CiState.Pending };
  }
  const failures = checks
    .filter((_, index) => states[index] === CiState.Failed)
    .map((check) =>
      check.__typename === "CheckRun"
        ? { name: check.name, url: check.detailsUrl ?? "" }
        : { name: check.context, url: check.targetUrl ?? "" },
    );
  return failures.length > 0
    ? { state: CiState.Failed, failures }
    : { state: CiState.Passed };
}

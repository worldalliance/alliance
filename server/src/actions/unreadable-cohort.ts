import {
  cohortExpressionSchema,
  type CohortExpression,
} from "@alliance/common/cohort-expression";
import { describeSchemaIssues } from "@alliance/common/zod-issues";
import type { ZodError } from "zod";

/** A stored cohort that doesn't match the schema. It selects an unknown set of members, so it is neither empty nor `null`. */
export class UnreadableCohort {
  constructor(
    readonly raw: unknown,
    private readonly error: ZodError,
  ) {}

  describe(): string {
    return describeSchemaIssues(this.error).join("; ");
  }
}

export type StoredCohort = CohortExpression | UnreadableCohort | null;

export function parseStoredCohort(value: unknown): StoredCohort {
  if (value == null) return null;
  // Entities are parsed in place, so one parsed twice arrives already wrapped.
  if (value instanceof UnreadableCohort) return value;
  const parsed = cohortExpressionSchema.safeParse(value);
  return parsed.success
    ? parsed.data
    : new UnreadableCohort(value, parsed.error);
}

/** The cohort as the column holds it, for admins to see and repair. */
export function rawCohort(cohort: StoredCohort): unknown {
  return cohort instanceof UnreadableCohort ? cohort.raw : cohort;
}

/** The expression to list references from; an unreadable cohort lists none. */
export function readableCohort(cohort: StoredCohort): CohortExpression | null {
  return cohort instanceof UnreadableCohort ? null : cohort;
}

/**
 * Thrown on evaluating an unreadable cohort, directly or through a condition
 * reading another task's cohort. An empty set would turn into everyone under
 * NOT.
 */
export class UnreadableCohortError extends Error {
  constructor(cohort: UnreadableCohort) {
    super(`Stored cohort can't be read: ${cohort.describe()}`);
    this.name = "UnreadableCohortError";
  }
}

/**
 * Whether some check gives `wanted`, stopping at the first that does. A check
 * that reads an unreadable cohort is unknown, so it throws only when no other
 * check settles the answer.
 */
export async function someCheckIs(
  wanted: boolean,
  checks: Array<() => Promise<boolean>>,
): Promise<boolean> {
  let unreadable: UnreadableCohortError | undefined;
  for (const check of checks) {
    try {
      if ((await check()) === wanted) return true;
    } catch (error) {
      if (!(error instanceof UnreadableCohortError)) throw error;
      unreadable ??= error;
    }
  }
  if (unreadable) throw unreadable;
  return false;
}

/**
 * For the outermost evaluation a reader makes: `fallback` where the cohort
 * can't be read. Decisions are saved for good, so they let the error through.
 */
export async function orIfUnreadable<T>(
  evaluation: Promise<T>,
  fallback: T,
): Promise<T> {
  try {
    return await evaluation;
  } catch (error) {
    if (error instanceof UnreadableCohortError) return fallback;
    throw error;
  }
}

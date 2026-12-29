/**
 * Parsed DTO wrappers
 *
 * The generated client types (`client/types.gen.ts`) model a jsonb-backed
 * field as a bare `{ [key: string]: unknown }`. These helpers validate such a
 * field once at the API boundary and hand back a real type. For
 * `cohortExpression` that means the same dto with a `CohortExpression` on it,
 * the client-side counterpart of the server's
 * `parseAction`/`parseFollowUpForm`.
 *
 * Unlike the server's request parsing, which throws because invalid input
 * there is a bug to fail fast on, these degrade so screens stay usable and can
 * show a warning instead of crashing. The failure is also logged here, with
 * the raw value unless it's a form, which may hold a member's details, so call
 * sites don't each need to.
 */

import {
  cohortExpressionSchema,
  type CohortExpression,
} from "@alliance/common/cohort-expression";
import {
  formSchema,
  type FormSchema,
} from "@alliance/common/forms/form-schema";
import {
  readFormulaChoices,
  type FormulaChoices,
} from "@alliance/common/forms/formula-choices";
import {
  readSavedMemberStats,
  type SavedMemberStats,
} from "@alliance/common/forms/member-stats";
import {
  assignedRowSchema,
  type AssignedRow,
} from "@alliance/common/forms/row-list-schema";
import {
  readVisibilityValidatorResults,
  type VisibilityValidatorResults,
} from "@alliance/common/forms/visibility";
import { R, type Result } from "@alliance/common/result";
import { z, type ZodError } from "zod";
import type { AdminActionDto, AdminFollowUpFormDto } from "./client/types.gen";

export type ParsedActionDto = Omit<AdminActionDto, "cohortExpression"> & {
  cohortExpression: CohortExpression | null;
};

export type ParsedFollowUpFormDto = Omit<
  AdminFollowUpFormDto,
  "cohortExpression"
> & {
  cohortExpression: CohortExpression | null;
};

function parseCohortExpressionField(
  value: unknown,
  context: string,
): { expression: CohortExpression | null; error: ZodError | null } {
  if (value == null) return { expression: null, error: null };
  const parsed = cohortExpressionSchema.safeParse(value);
  if (parsed.success) return { expression: parsed.data, error: null };
  console.error(
    `Stored cohort expression on ${context} failed to parse`,
    parsed.error,
    value,
  );
  return { expression: null, error: parsed.error };
}

export function parseActionDto(dto: AdminActionDto): {
  action: ParsedActionDto;
  cohortExpressionError: ZodError | null;
} {
  const { expression, error } = parseCohortExpressionField(
    dto.cohortExpression,
    `action ${dto.id}`,
  );
  return {
    action: { ...dto, cohortExpression: expression },
    cohortExpressionError: error,
  };
}

export function parseFollowUpFormDto(dto: AdminFollowUpFormDto): {
  followUpForm: ParsedFollowUpFormDto;
  cohortExpressionError: ZodError | null;
} {
  const { expression, error } = parseCohortExpressionField(
    dto.cohortExpression,
    `follow-up form ${dto.id}`,
  );
  return {
    followUpForm: { ...dto, cohortExpression: expression },
    cohortExpressionError: error,
  };
}

/**
 * A form response's saved `visibilityValidatorResults`, logging what
 * {@link readVisibilityValidatorResults} could not read so call sites don't
 * each need to.
 */
export function parseVisibilityValidatorResults(
  value: unknown,
): Result<VisibilityValidatorResults, ZodError> {
  const read = readVisibilityValidatorResults(value);
  if (R.isFailure(read)) {
    console.error(
      "Saved visibility validator results are not an object",
      read.error,
      value,
    );
    return read;
  }

  const { verdicts, unreadable } = read.value;
  if (unreadable.length > 0) {
    console.error(
      "Dropped unreadable saved visibility validator verdicts",
      unreadable,
      value,
    );
  }

  return R.success(verdicts);
}

/**
 * A form response's saved `formulaChoices`. One that won't read counts as
 * saving none.
 */
export function parseFormulaChoices(value: unknown): FormulaChoices {
  const read = readFormulaChoices(value);
  if (R.isFailure(read)) {
    console.error("Saved formula choices are unreadable", read.error, value);
    return {};
  }
  return read.value;
}

/** A form response's saved `memberStats`. Ones that won't read count as none. */
export function parseSavedMemberStats(value: unknown): SavedMemberStats | null {
  const read = readSavedMemberStats(value);
  if (R.isFailure(read)) {
    console.error("Saved member stats are unreadable", read.error, value);
    return null;
  }
  return read.value;
}

/** The row a response was submitted with; the server writes it validated. */
export function parseAssignedRow(value: unknown): AssignedRow | null {
  return assignedRowSchema.nullable().parse(value);
}

const storedSchemaShapeSchema = z.looseObject({
  pages: z.array(z.looseObject({ fields: z.array(z.unknown()) })),
});

/** What failed to parse and where, without the values there. */
const issuePlaces = (error: ZodError) =>
  error.issues.map(({ code, path }) => `${code} at ${path.join(".")}`);

/** A task form's schema, which fails when this build can't read every part of it. */
export function parseFormSchema(value: unknown): Result<FormSchema, ZodError> {
  const parsed = formSchema.safeParse(value);
  if (parsed.success) return R.success(parsed.data);
  console.error("Form schema is unreadable", issuePlaces(parsed.error));
  return R.failure(parsed.error);
}

/**
 * A stored form schema, live or a response's snapshot, as members are shown
 * it. It can fail rules added after it was written; the server serves it as
 * stored, so this does too. Null only when it isn't a form with pages of fields.
 */
export function parseStoredFormSchema(value: unknown): FormSchema | null {
  const parsed = formSchema.safeParse(value);
  if (parsed.success) return parsed.data;
  if (!storedSchemaShapeSchema.safeParse(value).success) {
    console.error(
      "Stored form schema is unreadable",
      issuePlaces(parsed.error),
    );
    return null;
  }
  // Safe as far as the server's own `formSchemaOf` is: it has a form's shape.
  return value as FormSchema;
}

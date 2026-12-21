import { z } from "zod";
import { MemberStat } from "./member-stats";

/**
 * Input names are written verbatim into the formula, so unlike variable names
 * they must be parseable as identifiers — a name outside this shape could never
 * be referenced by the formula that depends on it.
 */
export const VARIABLE_INPUT_NAME_REGEX = /^[A-Za-z_][A-Za-z0-9_]*$/;

// Bounded to a Postgres integer, the column type of a form id.
const sourceFormIdSchema = z.number().int().positive().max(2_147_483_647);

const listPropertiesSchema = z.record(
  z.string(),
  z.string().regex(VARIABLE_INPUT_NAME_REGEX),
);

const variableFieldInputSchema = z.strictObject({
  kind: z.literal("field"),
  fieldId: z.string(),
});

const variableListInputSchema = z.strictObject({
  kind: z.literal("list"),
  fieldId: z.string(),
  /** Row property name for each readable sub-field, keyed by sub-field id. */
  properties: listPropertiesSchema,
});

// Kinds of their own, not an optional id on `field` and `list`: a build that
// predates them fails the variable as an unknown input kind, where it would
// ignore an unknown key and read this form's answers instead.
const variableSourceFieldInputSchema = z.strictObject({
  kind: z.literal("sourceField"),
  sourceFormId: sourceFormIdSchema,
  fieldId: z.string(),
});

const variableSourceListInputSchema = z.strictObject({
  kind: z.literal("sourceList"),
  sourceFormId: sourceFormIdSchema,
  fieldId: z.string(),
  properties: listPropertiesSchema,
});

// A kind of its own, so a build that predates it fails the variable as an
// unknown input kind rather than reading the member's own answers.
const variableAggregateInputSchema = z.strictObject({
  kind: z.literal("aggregate"),
  sourceFormId: sourceFormIdSchema,
  fieldId: z.string(),
});

const variableAnsweredCountInputSchema = z.strictObject({
  kind: z.literal("answeredCount"),
  sourceFormId: sourceFormIdSchema,
  fieldId: z.string(),
});

const variableRandomInputSchema = z.strictObject({
  kind: z.literal("random"),
});

const variableMemberStatInputSchema = z.strictObject({
  kind: z.literal("memberStat"),
  stat: z.enum(MemberStat),
});

export const variableInputSchema = z.discriminatedUnion("kind", [
  variableFieldInputSchema,
  variableListInputSchema,
  variableSourceFieldInputSchema,
  variableSourceListInputSchema,
  variableAggregateInputSchema,
  variableAnsweredCountInputSchema,
  variableRandomInputSchema,
  variableMemberStatInputSchema,
]);
export type VariableInput = z.infer<typeof variableInputSchema>;

const KNOWN_VARIABLE_INPUT_KINDS: ReadonlySet<string> = new Set(
  variableInputSchema.options.map((option) => option.shape.kind.value),
);

export function isKnownVariableInputKind(kind: string): boolean {
  return KNOWN_VARIABLE_INPUT_KINDS.has(kind);
}
export type FieldReadingInput = Exclude<
  VariableInput,
  { kind: "random" | "memberStat" }
>;
export type VariableMemberStatInput = Extract<
  VariableInput,
  { kind: "memberStat" }
>;

const FIELDLESS_INPUT_KINDS: Record<VariableInput["kind"], boolean> = {
  field: false,
  list: false,
  sourceField: false,
  sourceList: false,
  aggregate: false,
  answeredCount: false,
  random: true,
  memberStat: true,
};

/**
 * Whether an input reads no question, its value coming from who the member
 * is. False for a kind this build doesn't know, so that kind still reaches the
 * unknown-kind checks of field-reading inputs.
 */
export function isFieldlessInput(
  input: VariableInput,
): input is Exclude<VariableInput, FieldReadingInput> {
  return FIELDLESS_INPUT_KINDS[input.kind] === true;
}
export type VariableFieldInput = Extract<
  VariableInput,
  { kind: "field" | "sourceField" }
>;
export type VariableListInput = Extract<
  VariableInput,
  { kind: "list" | "sourceList" }
>;
export type VariableSourceInput = Extract<
  VariableInput,
  { kind: "sourceField" | "sourceList" }
>;
export type VariableCountInput = Extract<
  VariableInput,
  { kind: "aggregate" | "answeredCount" }
>;

const LIST_INPUT_KINDS: Record<VariableInput["kind"], boolean> = {
  field: false,
  list: true,
  sourceField: false,
  sourceList: true,
  aggregate: false,
  answeredCount: false,
  random: false,
  memberStat: false,
};

export function isListInput(input: VariableInput): input is VariableListInput {
  return LIST_INPUT_KINDS[input.kind];
}

const SOURCE_INPUT_KINDS: Record<VariableInput["kind"], boolean> = {
  field: false,
  list: false,
  sourceField: true,
  sourceList: true,
  aggregate: false,
  answeredCount: false,
  random: false,
  memberStat: false,
};

/** Reads the member's own submissions to another form. */
export function isSourceInput(
  input: VariableInput,
): input is VariableSourceInput {
  return SOURCE_INPUT_KINDS[input.kind];
}

const COUNT_INPUT_KINDS: Record<VariableInput["kind"], boolean> = {
  field: false,
  list: false,
  sourceField: false,
  sourceList: false,
  aggregate: true,
  answeredCount: true,
  random: false,
  memberStat: false,
};

export function isCountInput(
  input: VariableInput,
): input is VariableCountInput {
  return COUNT_INPUT_KINDS[input.kind];
}

/** The stored form an input reads, or `undefined` for this form's live answers. */
export function inputSourceFormId(input: VariableInput): number | undefined {
  const { kind } = input;
  switch (kind) {
    case "field":
    case "list":
    case "random":
    case "memberStat":
      return undefined;
    case "sourceField":
    case "sourceList":
    case "aggregate":
    case "answeredCount":
      return input.sourceFormId;
    default:
      // Evaluation fails an input kind this build predates.
      kind satisfies never;
      return undefined;
  }
}

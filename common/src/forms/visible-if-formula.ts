import { z } from "zod";
import { deviceVisibilityTargetSchema } from "./device";
import { UserValueProperty } from "./user-properties";

const conditionEqualsSchema = z.strictObject({
  kind: z.literal("equals"),
  when: z.string(),
  equals: z.union([z.string(), z.number(), z.boolean(), z.null()]),
  sourceFormId: z.number().optional(),
});

const conditionIncludesOptionSchema = z.strictObject({
  kind: z.literal("includesOption"),
  when: z.string(),
  includesOption: z.string(),
  sourceFormId: z.number().optional(),
});

const conditionAnySelectedSchema = z.strictObject({
  kind: z.literal("anySelected"),
  when: z.string(),
  anySelected: z.boolean(),
  sourceFormId: z.number().optional(),
});

export enum SelectedCountComparison {
  GreaterThan = "gt",
  AtLeast = "gte",
  LessThan = "lt",
  AtMost = "lte",
  Equals = "eq",
}

const conditionSelectedCountSchema = z.strictObject({
  kind: z.literal("selectedCount"),
  when: z.string(),
  comparison: z.enum(SelectedCountComparison),
  count: z.number().int().min(0),
  sourceFormId: z.number().optional(),
});

const conditionHasValueSchema = z.strictObject({
  kind: z.literal("hasValue"),
  when: z.string(),
  hasValue: z.boolean(),
  sourceFormId: z.number().optional(),
});

const conditionValidatorSchema = z.strictObject({
  kind: z.literal("validator"),
  validatorId: z.number(),
  resultEquals: z.boolean().optional(),
});

/** A validator the form builder created and hasn't saved yet. */
export const isDraftValidatorId = (id?: number): id is number =>
  typeof id === "number" && id < 0;

const conditionDeviceTypeSchema = z.strictObject({
  kind: z.literal("deviceType"),
  deviceType: z.array(deviceVisibilityTargetSchema),
});

const conditionOutputBlockVisibleSchema = z.strictObject({
  kind: z.literal("outputBlockVisible"),
  outputBlockVisible: z.string(),
  isVisible: z.boolean().optional(),
});

const conditionUserHasCitySchema = z.strictObject({
  kind: z.literal("userHasCity"),
  userHasCity: z.boolean(),
});

const conditionUserPropertyHasValueSchema = z.strictObject({
  kind: z.literal("userPropertyHasValue"),
  property: z.enum(UserValueProperty),
  hasValue: z.boolean(),
});

/**
 * True when the user's first contract signing (their earliest `signed`
 * contract event) falls `before` / `onOrAfter` `date`. Users who have never
 * signed fail both comparisons.
 */
const conditionFirstContractSignedSchema = z.strictObject({
  kind: z.literal("firstContractSigned"),
  comparison: z.enum(["before", "onOrAfter"]),
  date: z.iso.datetime(),
});

/**
 * True when the user has completed at least `count` actions.
 */
const conditionCompletedActionCountSchema = z.strictObject({
  kind: z.literal("completedActionCount"),
  atLeast: z.number().int().min(0),
});

/**
 * True when the user is (`inGroup: true`) or isn't (`inGroup: false`) a member
 * of group `communityId`, or of any group when `communityId` is absent.
 * Members waiting to sign before joining are not in the group yet.
 */
const conditionInGroupSchema = z.strictObject({
  kind: z.literal("inGroup"),
  inGroup: z.boolean(),
  communityId: z.number().int().positive().optional(),
});

/**
 * True when the user has (`reviewedKoraTranscript: true`) or hasn't (`reviewedKoraTranscript: false`)
 * finished reviewing at least one Kora transcript, whichever task it came from.
 */
const conditionReviewedKoraTranscriptSchema = z.strictObject({
  kind: z.literal("reviewedKoraTranscript"),
  reviewedKoraTranscript: z.boolean(),
});

export const conditionSchema = z.discriminatedUnion("kind", [
  conditionEqualsSchema,
  conditionIncludesOptionSchema,
  conditionAnySelectedSchema,
  conditionSelectedCountSchema,
  conditionHasValueSchema,
  conditionValidatorSchema,
  conditionDeviceTypeSchema,
  conditionOutputBlockVisibleSchema,
  conditionUserHasCitySchema,
  conditionUserPropertyHasValueSchema,
  conditionFirstContractSignedSchema,
  conditionCompletedActionCountSchema,
  conditionInGroupSchema,
  conditionReviewedKoraTranscriptSchema,
]);

export type Condition = z.infer<typeof conditionSchema>;
export type ConditionKind = Condition["kind"];

/**
 * Conditions whose value comes from the viewer's account rather than from form
 * answers. They're resolved only while a user fills out a form, so they're
 * rejected on output-view blocks; a schema containing one needs the viewer's
 * visibility context (`GET /user/myvisibilitycontext`) to render, and the
 * server fetches the same values when stripping hidden answers at submission.
 */
export const CONDITION_KIND_IS_ACCOUNT_DERIVED = {
  equals: false,
  includesOption: false,
  anySelected: false,
  selectedCount: false,
  hasValue: false,
  validator: false,
  deviceType: false,
  outputBlockVisible: false,
  userHasCity: true,
  userPropertyHasValue: true,
  firstContractSigned: true,
  completedActionCount: true,
  inGroup: true,
  reviewedKoraTranscript: true,
} as const satisfies Record<ConditionKind, boolean>;

/**
 * The kinds flagged above, as a union — derived from the table so there is no
 * second list to keep in sync. Callers that fetch account state one value at a
 * time (rather than all of it) key off these.
 */
export type AccountDerivedConditionKind = {
  [K in ConditionKind]: (typeof CONDITION_KIND_IS_ACCOUNT_DERIVED)[K] extends true
    ? K
    : never;
}[ConditionKind];

export function isAccountDerivedConditionKind(
  kind: ConditionKind,
): kind is AccountDerivedConditionKind {
  return CONDITION_KIND_IS_ACCOUNT_DERIVED[kind];
}

const KNOWN_CONDITION_KINDS: ReadonlySet<string> = new Set(
  Object.keys(CONDITION_KIND_IS_ACCOUNT_DERIVED),
);

/**
 * Whether this build understands a condition kind at all.
 */
export function isKnownConditionKind(kind: string): kind is ConditionKind {
  return KNOWN_CONDITION_KINDS.has(kind);
}

/**
 * The question a condition reads an answer to, on this form or, with a
 * `sourceFormId`, another one; null for a condition that reads no answer.
 */
export function conditionFieldReference(
  condition: Condition,
): { fieldId: string; sourceFormId: number | null } | null {
  switch (condition.kind) {
    case "equals":
    case "includesOption":
    case "anySelected":
    case "selectedCount":
    case "hasValue":
      return {
        fieldId: condition.when,
        sourceFormId: condition.sourceFormId ?? null,
      };
    case "validator":
    case "deviceType":
    case "outputBlockVisible":
    case "userHasCity":
    case "userPropertyHasValue":
    case "firstContractSigned":
    case "completedActionCount":
    case "inGroup":
    case "reviewedKoraTranscript":
      return null;
    default:
      // A kind added in a newer build reads nothing this build can follow.
      // Renderers block such a schema outright, so skipping it is safe, and
      // render-time callers can't throw.
      condition satisfies never;
      return null;
  }
}

/** Formula tree for visibility: AND/OR of two operands, NOT of one. Leaves are condition names (e.g. condition1, condition2). */
export type FormulaNode =
  | { op: "AND"; left: FormulaNode; right: FormulaNode }
  | { op: "OR"; left: FormulaNode; right: FormulaNode }
  | { op: "NOT"; operand: FormulaNode }
  | string;

export const formulaNodeSchema: z.ZodType<FormulaNode> = z.lazy(() =>
  z.union([
    z.string(),
    z.strictObject({
      op: z.literal("AND"),
      left: formulaNodeSchema,
      right: formulaNodeSchema,
    }),
    z.strictObject({
      op: z.literal("OR"),
      left: formulaNodeSchema,
      right: formulaNodeSchema,
    }),
    z.strictObject({
      op: z.literal("NOT"),
      operand: formulaNodeSchema,
    }),
  ]),
);

/**
 * Named conditions (condition1, condition2, ...) plus a formula tree.
 *
 * Hand-written rather than z.infer: the inferred type trips TS7056 in
 * server's declaration emit.
 */
export type VisibleIfFormula = {
  conditions: Record<string, Condition>;
  formula: FormulaNode;
};
export const visibleIfFormulaSchema: z.ZodType<VisibleIfFormula> =
  z.strictObject({
    conditions: z.record(z.string(), conditionSchema),
    formula: formulaNodeSchema,
  });

export function evaluateVisibilityFormula(
  node: FormulaNode,
  results: Record<string, boolean>,
): boolean {
  return evaluateVisibilityFormulaWithUnknowns(node, results) === true;
}

/**
 * `evaluateVisibilityFormula` where a condition mapped to `undefined` could be
 * either: the result is `undefined` when it turns on one of those.
 */
export function evaluateVisibilityFormulaWithUnknowns(
  node: FormulaNode,
  results: Record<string, boolean | undefined>,
): boolean | undefined {
  if (typeof node === "string") {
    return Object.hasOwn(results, node) ? results[node] : false;
  }
  switch (node.op) {
    case "NOT": {
      const operand = evaluateVisibilityFormulaWithUnknowns(
        node.operand,
        results,
      );
      return operand === undefined ? undefined : !operand;
    }
    case "AND": {
      const left = evaluateVisibilityFormulaWithUnknowns(node.left, results);
      const right = evaluateVisibilityFormulaWithUnknowns(node.right, results);
      if (left === false || right === false) return false;
      return left && right;
    }
    case "OR": {
      const left = evaluateVisibilityFormulaWithUnknowns(node.left, results);
      const right = evaluateVisibilityFormulaWithUnknowns(node.right, results);
      if (left === true || right === true) return true;
      return left === undefined || right === undefined ? undefined : false;
    }
    default:
      node satisfies never;
      return false;
  }
}

import { actionCardsErrors } from "./action-cards";
import { conversationFieldErrors } from "./conversation";
import type { DisplayBlock } from "./display-blocks";
import { splitGroupRuns } from "./form-groups";
import {
  collectFieldLookup,
  isQuestionField,
  MAX_RANGE_OPTION_COUNT,
  MIN_RANGE_OPTION_COUNT,
  type AnyField,
  type FormSchema,
  type ListField,
  type OutputFieldBlock,
  type OutputViewSchema,
  type PageItem,
} from "./form-schema";
import { koraReviewPageErrors } from "./kora-intro";
import { isBackwardsPeriod } from "./member-stats";
import { pairedToggleErrors } from "./paired-toggles";
import { getRangeOptionCount, isValidRangeSelection } from "./range";
import { rowListErrors } from "./row-list";
import { unresolvableVariablesInSharedOutput } from "./variable-interpolation";
import type { SourceFormFields } from "./variable-scope";
import { collectVariableErrors } from "./variable-validate";
import {
  CONDITION_KIND_IS_ACCOUNT_DERIVED,
  conditionFieldReference,
  type Condition,
  type VisibleIfFormula,
} from "./visible-if-formula";

export enum ValidatedFormula {
  Visibility = "visibility",
  RequiredIf = "requiredIf",
}

export type FormSchemaValidationError = {
  viewId?: string;
  blockId: string;
  /** Set when the error is in one of the block's formulas. */
  formula?: ValidatedFormula;
  /** Set when the error is in this variable rather than in a block. */
  variable?: string;
  message: string;
};

type ContextKind = "input" | "output";

export type FormSchemaValidationContext = {
  /** Unset while the form is being created. */
  formId?: number;
  /** Must hold every form a variable or options formula input reads, except
   * those in `pendingSourceForms`. */
  sourceForms: SourceFormFields;
  /** Forms whose fields are still loading. A formula reading one skips the
   * checks that need its fields instead of reporting it missing. */
  pendingSourceForms?: ReadonlySet<number>;
};

export function validateFormSchema(
  schema: FormSchema,
  context: FormSchemaValidationContext = { sourceForms: new Map() },
): FormSchemaValidationError[] {
  const errors: FormSchemaValidationError[] = [];

  // A page's visibility must be decidable from answers given before reaching
  // it, so a formula may only reference fields on strictly earlier pages: a
  // same-page field can't be answered while its page is hidden, and a later
  // field is only answered after this page was already skipped.
  const earlierFieldIds = new Set<string>();
  for (const page of schema.pages ?? []) {
    const blockId = page.id ?? "<unnamed>";
    checkConditions(
      page.visibleIfFormula,
      { context: "input", blockId, formula: ValidatedFormula.Visibility },
      errors,
    );
    for (const cond of Object.values(page.visibleIfFormula?.conditions ?? {})) {
      const fieldId = getLocalFieldReference(cond);
      if (fieldId !== null && !earlierFieldIds.has(fieldId)) {
        errors.push({
          blockId,
          formula: ValidatedFormula.Visibility,
          message: `Page visibility references field "${fieldId}", which must be on an earlier page`,
        });
      }
    }
    const fields = page.fields ?? [];
    for (const { start } of splitGroupRuns(fields)) {
      errors.push({
        blockId: fields[start].id ?? "<unnamed>",
        message: "Elements in a group must be next to each other",
      });
    }
    for (const item of fields) {
      collectInputErrors(item, errors);
      collectDisplayContentErrors(item, undefined, errors);
      collectQuestionFieldIds(item, earlierFieldIds);
      collectGroupChatErrors(item, errors);
      collectActionCardErrors(item, errors);
    }
  }
  collectVisibilityCycleErrors(schema, errors);
  errors.push(...pairedToggleErrors(collectFieldLookup(schema.pages ?? [])));
  errors.push(...conversationFieldErrors(schema.pages ?? []));
  errors.push(...koraReviewPageErrors(schema));

  collectVariableErrors(schema, context, errors);
  if (schema.memberStatsPeriod && isBackwardsPeriod(schema.memberStatsPeriod)) {
    errors.push({
      blockId: "memberStatsPeriod",
      message: "The member stats' start date must be on or before the end date",
    });
  }
  errors.push(...rowListErrors(schema));
  for (const { name, location, viewId } of unresolvableVariablesInSharedOutput(
    schema,
  )) {
    errors.push({
      viewId,
      blockId: location,
      message: `Output views can't show #{${name}}, which reads submitted answers`,
    });
  }

  for (const view of schema.outputViews ?? []) {
    const outputBlockIds = new Set<string>();
    for (const b of view.blocks) {
      if (b.id) outputBlockIds.add(b.id);
    }

    for (const block of view.blocks) {
      const blockId = block.id ?? "<unnamed>";
      checkConditions(
        block.visibleIfFormula,
        {
          context: "output",
          allowedOutputBlockIds: outputBlockIds,
          viewId: view.id,
          blockId,
          formula: ValidatedFormula.Visibility,
        },
        errors,
      );
      collectDisplayContentErrors(block, view.id, errors);
    }

    collectCycleErrors(view, outputBlockIds, errors);
  }

  return errors;
}

function collectCycleErrors(
  view: OutputViewSchema,
  outputBlockIds: Set<string>,
  errors: FormSchemaValidationError[],
): void {
  const deps = new Map<string, string[]>();
  for (const block of view.blocks) {
    if (!block.id) continue;
    const edges: string[] = [];
    for (const cond of Object.values(
      block.visibleIfFormula?.conditions ?? {},
    )) {
      if (
        cond.kind === "outputBlockVisible" &&
        outputBlockIds.has(cond.outputBlockVisible)
      ) {
        edges.push(cond.outputBlockVisible);
      }
    }
    deps.set(block.id, edges);
  }

  for (const cycle of findCycles(deps)) {
    errors.push({
      viewId: view.id,
      blockId: cycle[0],
      formula: ValidatedFormula.Visibility,
      message: `Cycle in outputBlockVisible references: ${[
        ...cycle,
        cycle[0],
      ].join(" -> ")}`,
    });
  }
}

/**
 * Each field's id, with the in-form fields its own visibility formula reads.
 * Loops through a page's formula are not followed.
 */
export function visibilityDependencies(
  schema: FormSchema,
): Map<string, string[]> {
  const deps = new Map<string, string[]>();
  for (const field of collectFieldLookup(schema.pages ?? []).values()) {
    deps.set(
      field.id,
      Object.values(field.visibleIfFormula?.conditions ?? {}).flatMap(
        (cond) => getLocalFieldReference(cond) ?? [],
      ),
    );
  }
  return deps;
}

/** As validation reports it: the field ids along the cycle, from any of them. */
export const describeVisibilityCycle = (cycle: string[]): string =>
  cycle.length === 1
    ? `Visibility of "${cycle[0]}" depends on its own answer`
    : `Visibility conditions form a cycle: ${[...cycle, cycle[0]].join(" -> ")}`;

function collectVisibilityCycleErrors(
  schema: FormSchema,
  errors: FormSchemaValidationError[],
): void {
  for (const cycle of findCycles(visibilityDependencies(schema))) {
    errors.push({
      blockId: cycle[0],
      formula: ValidatedFormula.Visibility,
      message: describeVisibilityCycle(cycle),
    });
  }
}

/** Each distinct cycle in `deps`, as the node ids along it. */
function findCycles(deps: Map<string, string[]>): string[][] {
  const GRAY = 1;
  const BLACK = 2;
  const color = new Map<string, number>();
  const path: string[] = [];
  const reported = new Set<string>();
  const cycles: string[][] = [];

  const visit = (nodeId: string): void => {
    if (color.get(nodeId) === BLACK) return;
    color.set(nodeId, GRAY);
    path.push(nodeId);
    for (const dep of deps.get(nodeId) ?? []) {
      if (color.get(dep) === GRAY) {
        const cycleStart = path.indexOf(dep);
        const cycle = path.slice(cycleStart);
        const key = [...cycle].sort().join("|");
        if (!reported.has(key)) {
          reported.add(key);
          cycles.push(cycle);
        }
      } else {
        visit(dep);
      }
    }
    path.pop();
    color.set(nodeId, BLACK);
  };

  for (const id of deps.keys()) {
    visit(id);
  }
  return cycles;
}

/** The id of the field on this form a condition reads, if any. */
function getLocalFieldReference(cond: Condition): string | null {
  const reference = conditionFieldReference(cond);
  return reference?.sourceFormId === null ? reference.fieldId : null;
}

function collectQuestionFieldIds(item: PageItem, into: Set<string>): void {
  if (!isQuestionField(item)) return;
  into.add(item.id);
  if (item.kind === "list") {
    for (const subField of (item as ListField).fields ?? []) {
      into.add(subField.id);
    }
  }
}

function collectActionCardErrors(
  item: PageItem,
  errors: FormSchemaValidationError[],
): void {
  if (!isQuestionField(item) || item.kind !== "radio") return;
  for (const message of actionCardsErrors(item)) {
    errors.push({ blockId: item.id, message });
  }
}

function collectGroupChatErrors(
  item: PageItem,
  errors: FormSchemaValidationError[],
): void {
  if (!isQuestionField(item) || item.kind !== "list") return;
  for (const subField of item.fields) {
    if (subField.kind === "textarea" && subField.postToGroupChat) {
      errors.push({
        blockId: subField.id,
        message:
          "A question in a list can't post to the group chat. Move it out of the list or turn off posting",
      });
    }
  }
}

// The schema permits an empty display block, so save-time validation is the
// last chance to warn the author before the block renders nothing.
function collectDisplayContentErrors(
  item: AnyField | DisplayBlock | OutputFieldBlock,
  viewId: string | undefined,
  errors: FormSchemaValidationError[],
): void {
  if (!("type" in item) || item.type !== "display") return;
  const blockId = item.id ?? "<unnamed>";
  if (item.kind === "expertMessage" && item.text.trim() === "") {
    errors.push({
      viewId,
      blockId,
      message: "Expert message has no text. Write what the expert says",
    });
  }
  if (item.kind === "expertMessage" && item.expert === null) {
    errors.push({
      viewId,
      blockId,
      message: "Expert message has no expert. Pick one",
    });
  }
  if (item.kind === "images" && item.images.length === 0) {
    errors.push({
      viewId,
      blockId,
      message: "Images block has no images. Add one or remove the block",
    });
  }
  if (item.kind === "accordion") {
    if (item.sections.length === 0) {
      errors.push({
        viewId,
        blockId,
        message: "Accordion has no sections. Add one or remove the block",
      });
    }
    item.sections.forEach((section, index) => {
      if (section.title.trim().length === 0) {
        errors.push({
          viewId,
          blockId,
          message: `Accordion section ${index + 1} has no title. Name it or remove the section`,
        });
      }
      if (section.blocks.length === 0) {
        errors.push({
          viewId,
          blockId,
          message: `Accordion section ${index + 1} has no blocks. Add one or remove the section`,
        });
      }
      for (const nested of section.blocks) {
        collectDisplayContentErrors(nested, viewId, errors);
      }
    });
  }
}

function collectInputErrors(
  item: AnyField | DisplayBlock,
  errors: FormSchemaValidationError[],
): void {
  const blockId = item.id ?? "<unnamed>";
  checkConditions(
    item.visibleIfFormula,
    { context: "input", blockId, formula: ValidatedFormula.Visibility },
    errors,
  );
  if (!isQuestionField(item)) return;
  checkConditions(
    item.requiredIfFormula,
    { context: "input", blockId, formula: ValidatedFormula.RequiredIf },
    errors,
  );
  if (
    item.kind === "range" &&
    item.optionCount !== undefined &&
    !(
      Number.isInteger(item.optionCount) &&
      item.optionCount >= MIN_RANGE_OPTION_COUNT &&
      item.optionCount <= MAX_RANGE_OPTION_COUNT
    )
  ) {
    errors.push({
      blockId,
      message: `Number of options must be a whole number from ${MIN_RANGE_OPTION_COUNT} to ${MAX_RANGE_OPTION_COUNT}`,
    });
  }
  if (
    item.kind === "range" &&
    item.defaultValue != null &&
    !isValidRangeSelection(item, item.defaultValue)
  ) {
    errors.push({
      blockId,
      message: `Default selection must be a whole number from 1 to ${getRangeOptionCount(item)}`,
    });
  }
  if (item.kind === "list") {
    for (const subField of item.fields ?? []) {
      collectInputErrors(subField, errors);
    }
  }
}

type CheckCtx = {
  context: ContextKind;
  allowedOutputBlockIds?: Set<string>;
  viewId?: string;
  blockId: string;
  formula: ValidatedFormula;
};

function checkConditions(
  formula: VisibleIfFormula | undefined,
  ctx: CheckCtx,
  errors: FormSchemaValidationError[],
): void {
  const conditions = formula?.conditions;
  if (!conditions) return;
  for (const cond of Object.values(conditions)) {
    checkCondition(cond, ctx, errors);
  }
}

function checkCondition(
  cond: Condition,
  ctx: CheckCtx,
  errors: FormSchemaValidationError[],
): void {
  if (CONDITION_KIND_IS_ACCOUNT_DERIVED[cond.kind]) {
    if (ctx.context !== "input") {
      errors.push({
        viewId: ctx.viewId,
        blockId: ctx.blockId,
        formula: ctx.formula,
        message: `"${cond.kind}" condition is only valid on input fields`,
      });
    }
    if (
      cond.kind === "firstContractSigned" &&
      Number.isNaN(Date.parse(cond.date))
    ) {
      errors.push({
        viewId: ctx.viewId,
        blockId: ctx.blockId,
        formula: ctx.formula,
        message: `"firstContractSigned" condition has an invalid datetime: "${cond.date}"`,
      });
    }
    if (
      cond.kind === "completedActionCount" &&
      (!Number.isInteger(cond.atLeast) || cond.atLeast < 0)
    ) {
      errors.push({
        viewId: ctx.viewId,
        blockId: ctx.blockId,
        formula: ctx.formula,
        message: `"completedActionCount" condition has an invalid count: ${cond.atLeast}`,
      });
    }
    return;
  }
  if (cond.kind !== "outputBlockVisible") return;
  if (ctx.context !== "output") {
    errors.push({
      viewId: ctx.viewId,
      blockId: ctx.blockId,
      formula: ctx.formula,
      message:
        '"outputBlockVisible" condition is only valid on output-view blocks',
    });
    return;
  }
  if (!ctx.allowedOutputBlockIds?.has(cond.outputBlockVisible)) {
    errors.push({
      viewId: ctx.viewId,
      blockId: ctx.blockId,
      formula: ctx.formula,
      message: `References missing output block "${cond.outputBlockVisible}"`,
    });
  }
}

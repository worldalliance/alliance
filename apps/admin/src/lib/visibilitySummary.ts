import type { AnyField } from "@alliance/common/forms/form-schema";
import {
  SelectedCountComparison,
  type Condition,
  type VisibleIfFormula,
} from "@alliance/common/forms/visible-if-formula";
import { serializeVisibilityFormula } from "@alliance/shared/forms/visibilityFormula";
import { getOptionLabel } from "./questionAnswer";

const COMPARISON_SYMBOLS: Record<SelectedCountComparison, string> = {
  [SelectedCountComparison.GreaterThan]: ">",
  [SelectedCountComparison.AtLeast]: "≥",
  [SelectedCountComparison.LessThan]: "<",
  [SelectedCountComparison.AtMost]: "≤",
  [SelectedCountComparison.Equals]: "=",
};

const CONTRACT_COMPARISON_TEXT: Record<
  Extract<Condition, { kind: "firstContractSigned" }>["comparison"],
  string
> = {
  before: "before",
  onOrAfter: "on or after",
};

/** The question a rule reads, on this form or, given its id, another one. */
export type ConditionFieldLookup = (
  fieldId: string,
  sourceFormId: number | null,
) => AnyField | undefined;

export function describeCondition(
  condition: Condition,
  fieldOf: ConditionFieldLookup,
): string {
  switch (condition.kind) {
    case "equals":
    case "includesOption":
    case "anySelected":
    case "selectedCount":
    case "hasValue": {
      const sourceFormId = condition.sourceFormId ?? null;
      const field = fieldOf(condition.when, sourceFormId);
      const question = field?.label?.trim() || condition.when;
      const source =
        sourceFormId === null ? question : `${question} (form ${sourceFormId})`;
      const option = (value: unknown) =>
        JSON.stringify(
          (field && typeof value === "string"
            ? getOptionLabel(field, value)?.trim()
            : undefined) || value,
        );
      switch (condition.kind) {
        case "equals":
          return `${source} is ${option(condition.equals)}`;
        case "includesOption":
          return `${source} includes ${option(condition.includesOption)}`;
        case "anySelected":
          return `${source} has ${condition.anySelected ? "a" : "no"} selection`;
        case "selectedCount":
          return `${source} selections ${COMPARISON_SYMBOLS[condition.comparison]} ${condition.count}`;
        case "hasValue":
          return `${source} is ${condition.hasValue ? "answered" : "unanswered"}`;
        default:
          return condition satisfies never;
      }
    }
    case "validator":
      return `validator ${condition.validatorId} is ${condition.resultEquals ?? true}`;
    case "deviceType":
      return `device is ${condition.deviceType.join(" or ")}`;
    case "outputBlockVisible":
      return `block ${condition.outputBlockVisible} is ${condition.isVisible === false ? "hidden" : "visible"}`;
    case "userHasCity":
      return `user ${condition.userHasCity ? "has" : "has no"} city`;
    case "userPropertyHasValue":
      return `user ${condition.property} is ${condition.hasValue ? "set" : "unset"}`;
    case "firstContractSigned":
      return `first contract signed ${CONTRACT_COMPARISON_TEXT[condition.comparison]} ${condition.date}`;
    case "completedActionCount":
      return `completed actions ≥ ${condition.atLeast}`;
    case "inGroup":
      return `user is ${condition.inGroup ? "in" : "not in"} ${condition.communityId === undefined ? "any group" : `group ${condition.communityId}`}`;
    case "reviewedKoraTranscript":
      return `user has ${condition.reviewedKoraTranscript ? "reviewed a" : "not reviewed any"} Kora transcript`;
    default:
      throw new Error(
        `unknown condition: ${JSON.stringify(condition satisfies never)}`,
      );
  }
}

/** The formula with each condition name replaced by what it checks. */
export function summarizeVisibility(
  formula: VisibleIfFormula,
  fieldOf: ConditionFieldLookup,
): string {
  return serializeVisibilityFormula(formula.formula, (name) => {
    const condition = formula.conditions[name];
    return condition ? describeCondition(condition, fieldOf) : name;
  });
}

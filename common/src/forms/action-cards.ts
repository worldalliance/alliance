import { contributionErrors } from "./contribution";
import type { RadioField } from "./field-schemas";

export enum RadioDisplay {
  /** Swipeable cards, each option's value an action id. */
  ActionCards = "actionCards",
}

const ACTION_ID = /^[1-9][0-9]*$/;

/** The action ids a cards field shows, in option order. */
export function actionCardIds(field: Pick<RadioField, "options">): number[] {
  return field.options.flatMap(({ value }) =>
    ACTION_ID.test(value) ? [Number(value)] : [],
  );
}

/** Save-time errors for a radio field shown as action cards. */
export function actionCardsErrors(field: RadioField): string[] {
  if (field.display !== RadioDisplay.ActionCards) return [];
  if (field.options.length === 0)
    return ["Action cards need at least one task"];
  const errors = field.options
    .filter(({ value }) => !ACTION_ID.test(value))
    .map(({ label, value }) =>
      label || value
        ? `Update card "${label || value}" isn't a task. Pick a task for it`
        : "An update card has no task. Pick one or remove the card",
    );
  if (field.showContributions) {
    errors.push(
      ...field.options.flatMap(({ label, value, contribution }) =>
        contribution
          ? contributionErrors({ card: label || value, contribution })
          : [],
      ),
    );
  }
  if (!field.favoriteButton && (field.required || field.requiredIfFormula)) {
    errors.push(
      "Update cards without a favorite button have nothing to answer, so they can't be required",
    );
  }
  return errors;
}

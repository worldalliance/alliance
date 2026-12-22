import { RadioDisplay } from "./action-cards";
import type { RadioField } from "./field-schemas";
import {
  collectFieldLookup,
  isQuestionField,
  type FormSchema,
} from "./form-schema";
import { shareCardTexts } from "./share-card";
import type { VariableInput } from "./variable-inputs";
import { collectVariableReferences } from "./variables";

/** Inputs the server can resolve when it draws the card: it has the response and the member's stats, not other forms' histories or counts. */
const RESOLVED_ON_SERVER: Record<VariableInput["kind"], boolean> = {
  field: true,
  list: true,
  sourceField: false,
  sourceList: false,
  aggregate: false,
  answeredCount: false,
  random: false,
  memberStat: true,
};

export function shareCardErrors(schema: FormSchema): string[] {
  const card = schema.shareCard;
  if (!card) return [];
  const errors: string[] = [];
  const variables = new Map(
    (schema.variables ?? []).map((variable) => [variable.name, variable]),
  );
  for (const name of new Set(
    shareCardTexts(card).flatMap(collectVariableReferences),
  )) {
    const variable = variables.get(name);
    if (!variable) {
      errors.push(`The share card uses #{${name}}, which isn't a variable`);
    } else if (
      Object.values(variable.inputs).some(
        (input) => RESOLVED_ON_SERVER[input.kind] !== true,
      )
    ) {
      errors.push(
        `The share card can't use #{${name}}: only variables reading this form's answers or the member's stats can go on it`,
      );
    }
  }
  if (card.projectFieldId !== undefined) {
    if (
      !shareCardProjectFields(schema).some(
        ({ id }) => id === card.projectFieldId,
      )
    ) {
      errors.push(
        "The share card's project must come from an update-cards question with a favorite button",
      );
    }
  }
  const ids = card.backgrounds.map(({ id }) => id);
  if (new Set(ids).size !== ids.length) {
    errors.push("The share card's backgrounds need different ids");
  }
  return errors;
}

/** The update-cards questions with a favorite, which a share card can take its project from. */
export function shareCardProjectFields(schema: FormSchema): RadioField[] {
  return [...collectFieldLookup(schema.pages ?? []).values()].filter(
    (field): field is RadioField =>
      isQuestionField(field) &&
      field.kind === "radio" &&
      field.display === RadioDisplay.ActionCards &&
      field.favoriteButton === true,
  );
}

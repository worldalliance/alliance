import {
  DetailForm,
  detailForms,
  type ContributionQuestion,
} from "@alliance/common/forms/contribution";
import type { AnyField } from "@alliance/common/forms/form-schema";

export type TaskQuestion = {
  ids: string[];
  label: string;
  forms: DetailForm[];
  /** The answers that can decide who sees a sentence. */
  choices: { label: string; value: string }[];
};

export const DETAIL_FORM_LABELS: Record<DetailForm, string> = {
  [DetailForm.Amount]: "The number",
  [DetailForm.Total]: "Their numbers added up",
  [DetailForm.Words]: "Their words, if short",
  [DetailForm.Quote]: "Their words, quoted if long",
  [DetailForm.Weight]: "The weight or bags in their words",
  [DetailForm.Count]: "How many they answered",
};

function choicesOf(field: AnyField) {
  switch (field.kind) {
    case "radio":
    case "select":
      return field.options;
    case "checkbox":
      return [{ label: "Checked", value: "true" }];
    default:
      return [];
  }
}

/** A task's questions a sentence can use. Ones asked alike in several places, as per version of a task, are one. */
export function taskQuestions(fields: readonly AnyField[]): TaskQuestion[] {
  const questions = new Map<string, TaskQuestion>();
  for (const field of fields) {
    const forms = detailForms(field);
    const choices = choicesOf(field);
    if (forms.length === 0 && choices.length === 0) continue;
    const label = field.label?.trim() ?? "";
    const key = label
      ? JSON.stringify([
          field.kind,
          label,
          choices.map(({ value }) => value.trim()),
        ])
      : field.id;
    const same = questions.get(key);
    if (same) same.ids.push(field.id);
    else
      questions.set(key, {
        ids: [field.id],
        label: label || field.id,
        forms,
        choices,
      });
  }
  return [...questions.values()];
}

export const findQuestion = (
  questions: readonly TaskQuestion[],
  { fieldIds }: ContributionQuestion,
) => questions.find(({ ids }) => ids.includes(fieldIds[0]));

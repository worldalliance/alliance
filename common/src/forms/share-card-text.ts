import { R, type Result } from "../result";
import {
  collectVariableResolutionFields,
  variableInputFieldsById,
  type FormSchema,
} from "./form-schema";
import type { FormValue } from "./form-value";
import type { MemberStats } from "./member-stats";
import {
  DEFAULT_PROJECT_LABEL,
  shareCardTexts,
  type ShareCard,
} from "./share-card";
import { resolveVariableValues } from "./variable-evaluation";
import { collectVariableReferences, interpolateVariables } from "./variables";

export type ShareCardText = {
  headline: string;
  caption: string | null;
  projectLabel: string;
  callToAction: string;
};

export function resolveShareCardText(params: {
  schema: FormSchema;
  card: ShareCard;
  answers: Readonly<Record<string, FormValue>>;
  memberStats: MemberStats;
}): Result<ShareCardText, string> {
  const { schema, card, answers, memberStats } = params;
  const referenced = new Set(
    shareCardTexts(card).flatMap(collectVariableReferences),
  );
  const values = resolveVariableValues(
    schema.variables?.filter((variable) => referenced.has(variable.name)),
    {
      answers,
      fields: variableInputFieldsById(collectVariableResolutionFields(schema)),
      memberStats,
    },
  );
  if (!values.ok) return values;
  const fill = (text: string) => interpolateVariables(text, values.value);
  return R.success({
    headline: fill(card.headline),
    caption: card.caption ? fill(card.caption) : null,
    projectLabel: fill(card.projectLabel || DEFAULT_PROJECT_LABEL),
    callToAction: fill(card.callToAction),
  });
}

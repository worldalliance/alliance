import type { DeviceVisibilityTarget } from "./device";
import type { FormSchema, FormValue } from "./form-schema";
import {
  schemaWithSavedChoices,
  selectedFormulaChoices,
  type FormulaChoices,
} from "./formula-choices";
import { schemaWithResolvedOptions } from "./formula-options";
import { schemaWithMemberContent } from "./member-content";
import type { SavedMemberStats } from "./member-stats";
import {
  isMalformedListAnswer,
  isOutputAnswerShown,
  outputAnswers,
  redactToOutput,
} from "./output-resolution";
import type { VisibilityValidatorResults } from "./visibility";

export type SavedResponse = {
  schema: FormSchema;
  answers: Record<string, FormValue>;
  publicAnswers: Record<string, boolean>;
  validatorResults: VisibilityValidatorResults;
  deviceType: DeviceVisibilityTarget | undefined;
  formulaChoices: FormulaChoices;
  /** The submitter's `formRandomizationKey`, so a `random` input shows the pick they saw. */
  randomizationKey: string | undefined;
  /** The submitter's stats when they submitted; null for a guest or a form reading none. */
  memberStats: SavedMemberStats | null;
};

export type PostedOutput = {
  /** Only the output view's shown blocks and their fields, choices fixed in place of options formulas. */
  schema: FormSchema;
  answers: Record<string, FormValue>;
  publicAnswers: Record<string, boolean>;
  formulaChoices: FormulaChoices;
};

/**
 * What Activity posts for a response, which the member's success screen shows
 * too: null when no answer to a question marked for output is both given and
 * public. `response.schema` comes with the member's assigned row filled in;
 * the post carries no member's own display content.
 */
export function postedOutput(response: SavedResponse): {
  output: PostedOutput | null;
  /** Public list answers the view draws that aren't a list of rows, to report. */
  malformedListFieldIds: string[];
} {
  const saved = new Map(Object.entries(response.formulaChoices));
  const params = {
    schema: schemaWithResolvedOptions(response.schema, saved),
    answers: response.answers,
    validatorResults: response.validatorResults,
    deviceType: response.deviceType,
    publicAnswers: response.publicAnswers,
  };
  const answers = outputAnswers(params);
  const isAnswerShown = answers.some(isOutputAnswerShown);
  // A malformed list alone still redacts, so it gets reported.
  if (!isAnswerShown && !answers.some(isMalformedListAnswer)) {
    return { output: null, malformedListFieldIds: [] };
  }
  const redacted = redactToOutput({
    ...params,
    randomizationKey: response.randomizationKey,
    memberStats: response.memberStats ?? undefined,
  });
  const { malformedListFieldIds } = redacted;
  const [view] = redacted.schema.outputViews;
  if (!isAnswerShown || !view?.blocks.length) {
    return { output: null, malformedListFieldIds };
  }
  const formulaChoices = selectedFormulaChoices({
    schema: redacted.schema,
    answers: redacted.answers,
    options: saved,
  });
  return {
    output: {
      schema: schemaWithMemberContent(
        schemaWithSavedChoices(redacted.schema, formulaChoices),
        null,
      ),
      answers: redacted.answers,
      // Web and mobile cards, released app builds included, draw an output
      // only when publicAnswers has an entry. The view id gives it one when
      // only display blocks show, without naming any answer.
      publicAnswers: {
        [view.id]: true,
        ...Object.fromEntries(
          Object.keys(redacted.answers).map((fieldId) => [fieldId, true]),
        ),
      },
      formulaChoices,
    },
    malformedListFieldIds,
  };
}

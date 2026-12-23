import {
  deviceVisibilityTargetSchema,
  type DeviceVisibilityTarget,
} from "@alliance/common/forms/device";
import type { FormSchema, FormValue } from "@alliance/common/forms/form-schema";
import { selectedFormulaChoices } from "@alliance/common/forms/formula-choices";
import type { ResolvedOptions } from "@alliance/common/forms/formula-options";
import {
  postedOutput,
  type SavedResponse,
} from "@alliance/common/forms/posted-output";
import type { VisibilityValidatorResults } from "@alliance/common/forms/visibility";
import { R } from "@alliance/common/result";
import { useMemo } from "react";
import type { FormResponseDto, FormResponseOutputDto } from "../client";
import {
  parseFormulaChoices,
  parseSavedMemberStats,
  parseStoredFormSchema,
  parseVisibilityValidatorResults,
} from "../parsed-dtos";
import { evaluatedMemberStats, type MemberStatsState } from "./useMemberStats";

/** What Activity posts for a response, in the shape its card draws; null when it posts nothing. */
function postedSubmission(params: {
  id: number;
  formId: number;
  response: SavedResponse;
}): FormResponseOutputDto | null {
  const { output } = postedOutput(params.response);
  if (!output) return null;
  return {
    id: params.id,
    formId: params.formId,
    answers: output.answers,
    publicAnswers: output.publicAnswers,
    deviceType: params.response.deviceType ?? null,
    schemaSnapshot: output.schema,
    visibilityValidatorResults: {},
  };
}

const allPublic = (answers: Record<string, unknown>) =>
  Object.fromEntries(Object.keys(answers).map((id) => [id, true]));

/** What Activity posts for a saved response the server returned; `ownView` includes what it keeps private. */
function postedSubmissionOf(
  response: FormResponseDto,
  randomizationKey: string,
  { ownView = false }: { ownView?: boolean } = {},
): FormResponseOutputDto | null {
  const schema = parseStoredFormSchema(response.schemaSnapshot);
  if (!schema) return null;
  return postedSubmission({
    id: response.id,
    formId: response.formId,
    response: {
      schema,
      // The server validated these against the form when it saved them.
      answers: response.answers as Record<string, FormValue>,
      publicAnswers: ownView
        ? allPublic(response.answers)
        : Object.fromEntries(
            Object.entries(response.publicAnswers).map(([id, shared]) => [
              id,
              shared === true,
            ]),
          ),
      validatorResults: R.unwrapOr(
        parseVisibilityValidatorResults(response.visibilityValidatorResults),
        {},
      ),
      deviceType: deviceVisibilityTargetSchema.safeParse(response.deviceType)
        .data,
      formulaChoices: parseFormulaChoices(response.formulaChoices),
      randomizationKey,
      memberStats: parseSavedMemberStats(response.memberStats),
    },
  });
}

export const usePostedSubmission = (
  response: FormResponseDto | null | undefined,
  randomizationKey: string,
) =>
  useMemo(
    () => (response ? postedSubmissionOf(response, randomizationKey) : null),
    [response, randomizationKey],
  );

/** The parts of a flow's form state a post is built from. */
type FormState = {
  schema: FormSchema;
  publicAnswers: Record<string, boolean>;
  visibilityValidatorResults: VisibilityValidatorResults;
  deviceType: DeviceVisibilityTarget;
  resolvedOptions: ResolvedOptions;
  randomizationKey: string;
  memberStats: MemberStatsState;
};

/**
 * What a success screen shows: the post the saved response makes, or for a
 * flow that saves nothing, such as a preview, the post its answers would make.
 * A form that asks there whether to share shows it whatever the choice.
 */
export function completionSubmission(params: {
  saved: FormResponseDto | null;
  form: FormState;
  unsaved: { formId: number; answers: Record<string, FormValue> } | null;
}): FormResponseOutputDto | null {
  const { saved, form, unsaved } = params;
  const ownView = !!form.schema.askSharingOnCompletion;
  if (saved) {
    return postedSubmissionOf(saved, form.randomizationKey, { ownView });
  }
  if (!unsaved) return null;
  const { formId, answers } = unsaved;
  return postedSubmission({
    id: 0,
    formId,
    response: {
      schema: form.schema,
      answers,
      publicAnswers: ownView ? allPublic(answers) : form.publicAnswers,
      validatorResults: form.visibilityValidatorResults,
      deviceType: form.deviceType,
      formulaChoices: selectedFormulaChoices({
        schema: form.schema,
        answers,
        options: form.resolvedOptions,
      }),
      randomizationKey: form.randomizationKey,
      memberStats: evaluatedMemberStats(form.memberStats) ?? null,
    },
  });
}

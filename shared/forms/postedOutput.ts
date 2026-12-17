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
import { formRandomizationKey } from "@alliance/common/forms/randomization-key";
import type { VisibilityValidatorResults } from "@alliance/common/forms/visibility";
import { R } from "@alliance/common/result";
import { useMemo } from "react";
import type { FormResponseDto, FormResponseOutputDto } from "../client";
import {
  parseFormulaChoices,
  parseStoredFormSchema,
  parseVisibilityValidatorResults,
} from "../parsed-dtos";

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

/** What Activity posts for a saved response the server returned. */
export function postedSubmissionOf(
  response: FormResponseDto,
  memberId: number | undefined,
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
      publicAnswers: Object.fromEntries(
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
      randomizationKey: formRandomizationKey({
        formId: response.formId,
        activeUserKey: memberId === undefined ? null : String(memberId),
      }),
    },
  });
}

export const usePostedSubmission = (
  response: FormResponseDto | null | undefined,
  memberId: number | undefined,
) =>
  useMemo(
    () => (response ? postedSubmissionOf(response, memberId) : null),
    [response, memberId],
  );

/** The parts of a flow's form state a post is built from. */
type FormState = {
  schema: FormSchema;
  publicAnswers: Record<string, boolean>;
  visibilityValidatorResults: VisibilityValidatorResults;
  deviceType: DeviceVisibilityTarget;
  resolvedOptions: ResolvedOptions;
  randomizationKey: string;
};

/**
 * What a success screen shows: the post the saved response makes, or for a
 * flow that saves nothing, such as a preview, the post its answers would make.
 */
export function completionSubmission(params: {
  saved: FormResponseDto | null;
  memberId: number | undefined;
  unsaved: {
    formId: number;
    answers: Record<string, FormValue>;
    form: FormState;
  } | null;
}): FormResponseOutputDto | null {
  const { saved, memberId, unsaved } = params;
  if (saved) return postedSubmissionOf(saved, memberId);
  if (!unsaved) return null;
  const { formId, answers, form } = unsaved;
  return postedSubmission({
    id: 0,
    formId,
    response: {
      schema: form.schema,
      answers,
      publicAnswers: form.publicAnswers,
      validatorResults: form.visibilityValidatorResults,
      deviceType: form.deviceType,
      formulaChoices: selectedFormulaChoices({
        schema: form.schema,
        answers,
        options: form.resolvedOptions,
      }),
      randomizationKey: form.randomizationKey,
    },
  });
}

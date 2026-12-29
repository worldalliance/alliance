import { deviceVisibilityTargetSchema } from "@alliance/common/forms/device";
import type { FormSchema, FormValue } from "@alliance/common/forms/form-schema";
import type { MemberStats } from "@alliance/common/forms/member-stats";
import { formRandomizationKey } from "@alliance/common/forms/randomization-key";
import { R } from "@alliance/common/result";
import { useMemo } from "react";
import type { FormResponseDto, FormResponseOutputDto } from "./client";
import { resolveOutputItems, type ResolvedOutputItem } from "./outputrenderer";
import { parseVisibilityValidatorResults } from "./parsed-dtos";

export type OutputSource = {
  submission?: FormResponseOutputDto | FormResponseDto | null;
  viewId?: string;
  /** The member who submitted `submission`, whose pick a `random` input shows. */
  submitterId?: number;
  /** Needed only where the server hasn't filled the view's formulas in, as in a preview. */
  memberStats?: MemberStats;
};

type SubmissionWithPublicAnswers =
  | (FormResponseOutputDto & { publicAnswers?: Record<string, boolean> })
  | (FormResponseDto & { publicAnswers?: Record<string, boolean> });

/** The items of the selected output view; empty without a submission or when its schema has no output views. */
export function useOutputItems({
  submission,
  viewId,
  submitterId,
  memberStats,
}: OutputSource): ResolvedOutputItem[] {
  return useMemo(() => {
    if (!submission) return [];
    const { publicAnswers } = submission as SubmissionWithPublicAnswers;
    return resolveOutputItems({
      schema: submission.schemaSnapshot as unknown as FormSchema,
      answers: submission.answers as Record<string, FormValue>,
      viewId,
      validatorResults: R.unwrapOr(
        parseVisibilityValidatorResults(submission.visibilityValidatorResults),
        {},
      ),
      deviceType: deviceVisibilityTargetSchema.safeParse(submission.deviceType)
        .data,
      publicAnswers,
      memberStats,
      randomizationKey:
        submitterId === undefined
          ? undefined
          : formRandomizationKey({
              formId: submission.formId,
              activeUserKey: String(submitterId),
            }),
    }).items;
  }, [submission, viewId, submitterId, memberStats]);
}

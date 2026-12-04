import type { ImageField } from "@alliance/common/forms/form-schema";

/**
 * The member's current picture for an unanswered photo field to show, or null.
 * Leaving the field empty keeps that picture only when the field would set it
 * and may be skipped; otherwise the card would show a photo the answer lacks.
 */
export const shownProfilePicture = (params: {
  field: Pick<ImageField, "autoExtractUserData">;
  profilePicture: string | null | undefined;
  locked: boolean;
  required: boolean;
}): string | null =>
  params.locked || params.required || !params.field.autoExtractUserData
    ? null
    : (params.profilePicture ?? null);

import { type AnyField } from "@alliance/common/forms/form-schema";
import { outputFieldPublicToggle } from "../lib/copy";

export type PublicToggle = {
  label: string;
  checked: boolean;
  sharePubliclyWhen: (checked: boolean) => boolean;
};

/** The checkbox that keeps an output from other members, checked while it's kept. */
export function publicToggle(sharePublicly: boolean): PublicToggle {
  return {
    label: outputFieldPublicToggle.hidePublicly,
    checked: !sharePublicly,
    sharePubliclyWhen: (checked) => !checked,
  };
}

/**
 * The profile shows its photo and description to other members whatever
 * Activity does, so hiding the response there wouldn't keep it private.
 */
const writesToProfile = (field: AnyField): boolean =>
  (field.kind === "textarea" ||
    field.kind === "image" ||
    field.kind === "file") &&
  !!field.autoExtractUserData;

export function outputPublicToggle(
  field: AnyField,
  sharePublicly: boolean,
): PublicToggle | null {
  if (!field.output?.output || writesToProfile(field)) return null;
  return publicToggle(sharePublicly);
}

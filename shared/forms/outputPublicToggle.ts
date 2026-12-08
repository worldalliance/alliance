import { type AnyField } from "@alliance/common/forms/form-schema";
import { outputFieldPublicToggle } from "../lib/copy";

export type PublicToggle = {
  label: string;
  checked: boolean;
  sharePubliclyWhen: (checked: boolean) => boolean;
};

/** The checkbox that decides whether other members see an output: it shows it when private by default, and hides it otherwise. */
export function publicToggle(params: {
  privateByDefault: boolean;
  sharePublicly: boolean;
}): PublicToggle {
  const makePublic = params.privateByDefault;
  return {
    label: makePublic
      ? outputFieldPublicToggle.showPublicly
      : outputFieldPublicToggle.hidePublicly,
    checked: makePublic ? params.sharePublicly : !params.sharePublicly,
    sharePubliclyWhen: (checked) => (makePublic ? checked : !checked),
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
  return publicToggle({
    privateByDefault: !!field.output.privateByDefault,
    sharePublicly,
  });
}

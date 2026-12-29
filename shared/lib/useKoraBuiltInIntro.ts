import { koraIntroHasContent } from "@alliance/common/forms/kora-intro";
import { type KoraForm, KoraFormStatus, useKoraForm } from "./useKoraForm";

/**
 * Whether a Kora review action opens on the built-in intro pages rather than
 * its task form's: null while loading, and false when the form fails.
 */
export function showsBuiltInIntro(koraForm: KoraForm): boolean | null {
  switch (koraForm.status) {
    case KoraFormStatus.Loading:
      return null;
    case KoraFormStatus.Failed:
      return false;
    case KoraFormStatus.NoForm:
      return true;
    case KoraFormStatus.Ready:
      return !koraIntroHasContent(koraForm.schema);
    default:
      throw new Error(`unknown status: ${koraForm satisfies never}`);
  }
}

export const useKoraBuiltInIntro = (actionId: number | null) =>
  showsBuiltInIntro(useKoraForm(actionId));

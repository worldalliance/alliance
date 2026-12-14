import { useCallback } from "react";
import { koraWrapUpSubmit, type SubmitFormDto } from "../client";
import { useInvalidateVisibilityContext } from "./useVisibilityContext";

/** Sends the member's answers to a completed Kora review action's wrap-up. */
export function useKoraWrapUpSubmit(actionId: number) {
  const invalidateVisibilityContext = useInvalidateVisibilityContext();
  return useCallback(
    async (data: SubmitFormDto) => {
      const result = await koraWrapUpSubmit({
        path: { id: actionId },
        body: { ...data, actionId },
        throwOnError: false,
      });
      // Other forms' conditions and formulas can read these answers.
      if (result.response.ok) invalidateVisibilityContext();
      return result;
    },
    [actionId, invalidateVisibilityContext],
  );
}

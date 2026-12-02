import { GENERIC_FAILURE } from "@alliance/common/errorMessage";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { koraActionReviewWithdraw } from "../client";
import type { ActionWithdrawal } from "./actionTaskPanel";
import { useRecordActionRelation } from "./actionsListPage";
import { currentSession } from "./sessionStores";
import { useInvalidateVisibilityContext } from "./useVisibilityContext";

export type KoraWithdrawal = Omit<ActionWithdrawal, "partialFormData">;

/** Withdraws the member from a Kora review action, calling `onWithdrawn` once the server records it. */
export function useKoraActionWithdraw(params: {
  actionId: number;
  onWithdrawn: () => void;
}) {
  const { actionId, onWithdrawn } = params;
  const queryClient = useQueryClient();
  const recordRelation = useRecordActionRelation();
  const invalidateVisibilityContext = useInvalidateVisibilityContext();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const withdraw = useCallback(
    async (withdrawal: KoraWithdrawal) => {
      setPending(true);
      setError(null);
      const session = currentSession(queryClient);
      const result = await koraActionReviewWithdraw({
        path: { id: actionId },
        body: withdrawal,
        throwOnError: false,
      }).catch(() => null);
      setPending(false);
      if (!result?.response.ok) {
        setError(GENERIC_FAILURE);
        return;
      }
      recordRelation({ actionId, relation: "declined", session });
      invalidateVisibilityContext();
      onWithdrawn();
    },
    [
      actionId,
      invalidateVisibilityContext,
      onWithdrawn,
      queryClient,
      recordRelation,
    ],
  );

  return { withdraw, pending, error };
}

import type { KoraShareChoice } from "@alliance/common/kora";
import {
  koraActionReviewChooseShare,
  koraActionReviewShare,
  koraSharesMine,
} from "@alliance/shared/client";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export function useKoraActionShare(actionId: number) {
  return useQuery({
    queryKey: queryKeys.koraActionShare(actionId),
    queryFn: () =>
      koraActionReviewShare({
        path: { id: actionId },
        throwOnError: true,
      }).then((res) => res.data),
  });
}

export function useKoraShares() {
  return useQuery({
    queryKey: queryKeys.koraShares(),
    queryFn: () =>
      koraSharesMine({ throwOnError: true }).then((res) => res.data),
  });
}

/** Saves a member's share choice for a Kora review action; `None` takes a shared statement down. */
export function useChooseKoraShare() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params: { actionId: number; choice: KoraShareChoice }) =>
      koraActionReviewChooseShare({
        path: { id: params.actionId },
        body: { choice: params.choice },
        throwOnError: true,
      }).then((res) => res.data),
    onSuccess: (share, { actionId }) => {
      queryClient.setQueryData(queryKeys.koraActionShare(actionId), { share });
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.koraShares() }),
  });
}

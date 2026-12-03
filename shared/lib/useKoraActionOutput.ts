import { GENERIC_FAILURE } from "@alliance/common/errorMessage";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  koraActionReviewOutput,
  koraActionReviewShare,
  type KoraActionOutputDto,
} from "../client";
import { queryKeys } from "./queryKeys";

/** The member's output for a Kora review action they completed, and the toggle that shares it with other members. */
export function useKoraActionOutput(actionId: number) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.koraActionOutput(actionId);
  const query = useQuery({
    queryKey,
    queryFn: () =>
      koraActionReviewOutput({
        path: { id: actionId },
        throwOnError: true,
      }).then((res) => res.data),
  });
  const share = useMutation({
    mutationFn: (sharePublicly: boolean) =>
      koraActionReviewShare({
        path: { id: actionId },
        body: { sharePublicly },
        throwOnError: true,
      }).then((res) => res.data),
    onSuccess: (data: KoraActionOutputDto) => {
      queryClient.setQueryData(queryKey, data);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.activitiesAll(),
      });
    },
  });
  return {
    output: query.data?.output,
    sharePublicly:
      (share.isPending ? share.variables : undefined) ??
      query.data?.sharePublicly ??
      false,
    // Ignored while a change is saving, so two can't land out of order.
    setSharePublicly: (sharePublicly: boolean) => {
      if (!share.isPending) share.mutate(sharePublicly);
    },
    error: share.isError ? GENERIC_FAILURE : null,
  };
}

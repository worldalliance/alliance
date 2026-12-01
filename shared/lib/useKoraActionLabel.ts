import { useQuery } from "@tanstack/react-query";
import { koraActionReviewProgress } from "../client";
import { taskFlow } from "./copy";
import { queryKeys } from "./queryKeys";

/**
 * The label of a Kora review task's button, or null until it's known whether
 * the member has started the review. A failed check reads as not started.
 */
export function useKoraActionLabel(params: {
  actionId: number;
  enabled: boolean;
}): string | null {
  const { data, isPending } = useQuery({
    queryKey: queryKeys.koraActionProgress(params.actionId),
    queryFn: () =>
      koraActionReviewProgress({
        path: { id: params.actionId },
        throwOnError: true,
      }).then((res) => res.data.started),
    enabled: params.enabled,
    retry: false,
  });
  if (isPending) return null;
  return data ? taskFlow.continue : taskFlow.begin;
}

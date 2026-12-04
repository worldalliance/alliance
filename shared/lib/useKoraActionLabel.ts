import { useQuery } from "@tanstack/react-query";
import { koraActionReviewProgress } from "../client";
import { taskFlow } from "./copy";
import { queryKeys } from "./queryKeys";

export function useKoraActionProgress(params: {
  actionId: number;
  enabled: boolean;
}) {
  return useQuery({
    queryKey: queryKeys.koraActionProgress(params.actionId),
    queryFn: () =>
      koraActionReviewProgress({
        path: { id: params.actionId },
        throwOnError: true,
      }).then((res) => res.data),
    enabled: params.enabled,
    retry: false,
  });
}

/**
 * The label of a Kora review task's button, or null until it's known whether
 * the member has started the review. A failed check reads as not started.
 */
export function useKoraActionLabel(params: {
  actionId: number;
  enabled: boolean;
}): string | null {
  const { data, isPending } = useKoraActionProgress(params);
  if (isPending) return null;
  return data?.started ? taskFlow.continue : taskFlow.begin;
}

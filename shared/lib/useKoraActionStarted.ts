import { useQuery } from "@tanstack/react-query";
import { koraActionReviewProgress } from "../client";
import { taskFlow } from "./copy";
import { queryKeys } from "./queryKeys";

/**
 * Whether the member has started a Kora review action's review, or null until
 * that's known. A failed check reads as not started.
 */
export function useKoraActionStarted(params: {
  actionId: number;
  enabled: boolean;
}): boolean | null {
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
  return data ?? false;
}

export const koraActionBeginLabel = (started: boolean | null) =>
  started ? taskFlow.continue : taskFlow.begin;

import { KoraReviewPhase } from "@alliance/common/kora";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { koraReviewMore } from "../client";
import { queryKeys } from "./queryKeys";
import { useKoraActionProgress } from "./useKoraActionLabel";

/**
 * "Review more transcripts" after a member's Kora review action: whether to
 * offer it, and starting it. `onStarted` opens the project's review page,
 * which then resumes the started review.
 */
export type KoraReviewMore = ReturnType<typeof useKoraReviewMore>;

export function useKoraReviewMore(params: {
  actionId: number;
  enabled: boolean;
  onStarted: () => void;
}) {
  const queryClient = useQueryClient();
  const progress = useKoraActionProgress(params);
  const start = useMutation({
    mutationFn: () =>
      koraReviewMore({ throwOnError: true }).then((res) => res.data),
    onSuccess: (state) => {
      if (state.phase === KoraReviewPhase.Reviewing) {
        params.onStarted();
        return;
      }
      // Nothing was left to review after all, so the refetch hides the button.
      void queryClient.invalidateQueries({
        queryKey: queryKeys.koraActionProgress(params.actionId),
      });
    },
  });
  return {
    available: params.enabled && progress.data?.moreAvailable === true,
    start: () => start.mutate(),
    pending: start.isPending,
    failed: start.isError,
  };
}

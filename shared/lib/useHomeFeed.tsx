import { actionFeedHomeFeed } from "@alliance/shared/client";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { useFeedQuery } from "./feedHelpers";

export type UseHomeFeedProps = {
  comments?: boolean;
  limit?: number;
};

/** The feed as the tasks page shows it, for every reader of it to share one load. */
export const HOME_FEED: UseHomeFeedProps = { comments: true, limit: 5 };

const QUERY_KEY_ROOT = "useHomeFeed";

// Surface a just-completed action / follow-up in the user's own feed.
// resetQueries (not invalidate) avoids refetching every loaded page of the
// paginated feed.
export function useResetHomeFeed(): () => void {
  const queryClient = useQueryClient();
  return useCallback(
    () => void queryClient.resetQueries({ queryKey: [QUERY_KEY_ROOT] }),
    [queryClient],
  );
}

const useHomeFeed = (props: UseHomeFeedProps = {}) => {
  const limit = props.limit ?? 20;
  const comments = props.comments ?? false;

  return useFeedQuery({
    queryKey: [QUERY_KEY_ROOT, limit, comments],
    comments,
    limit,
    fetchItems: ({ before, signal }) =>
      actionFeedHomeFeed({
        query: {
          limit: limit.toString(),
          before: before ?? new Date().toISOString(),
          comments,
        },
        throwOnError: true,
        signal,
      }).then((response) => response.data),
  });
};

export default useHomeFeed;

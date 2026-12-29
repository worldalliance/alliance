import { actionFeedHomeFeed } from "@alliance/shared/client";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useCallback } from "react";
import { useFeedQuery } from "./feedHelpers";

export type UseHomeFeedProps = {
  comments?: boolean;
  limit?: number;
};

/** The feed as the tasks page shows it, on web and in the app. */
export const HOME_FEED: UseHomeFeedProps = { comments: true, limit: 5 };

const QUERY_KEY_ROOT = "useHomeFeed";

// Surface a just-completed action / follow-up in the user's own feed.
// Only the first page is kept and refetched, so the feed stays drawn meanwhile.
export function useResetHomeFeed(): () => void {
  const queryClient = useQueryClient();
  return useCallback(() => {
    const queryKey = [QUERY_KEY_ROOT];
    queryClient.setQueriesData<InfiniteData<unknown>>(
      { queryKey },
      (data) =>
        data && {
          pages: data.pages.slice(0, 1),
          pageParams: data.pageParams.slice(0, 1),
        },
    );
    // Invalidating would keep a first load already running, which may predate the completion.
    void queryClient.resetQueries({
      queryKey,
      predicate: (query) => query.state.data === undefined,
    });
    void queryClient.invalidateQueries({ queryKey });
  }, [queryClient]);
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

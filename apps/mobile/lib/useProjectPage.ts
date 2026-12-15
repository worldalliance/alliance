import { projectPageFindOne } from "@alliance/shared/client";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { useQuery } from "@tanstack/react-query";

/** Under `queryKeys.actions()`, so anything that invalidates the member's actions refreshes the page's counts too. */
export const projectPageQueryKey = (actionId: number) =>
  [...queryKeys.actions(), "projectPage", actionId] as const;

export function useProjectPage(actionId: number) {
  return useQuery({
    queryKey: projectPageQueryKey(actionId),
    queryFn: ({ signal }) =>
      projectPageFindOne({
        path: { id: actionId },
        throwOnError: true,
        signal,
      }).then((res) => res.data),
    staleTime: 0,
  });
}

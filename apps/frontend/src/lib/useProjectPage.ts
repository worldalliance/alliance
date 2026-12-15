import { projectPageFindOne } from "@alliance/shared/client";
import { useQuery } from "@tanstack/react-query";

/** The project page `/actions/:actionId` shows, keyed by sign-in because the
 * layout and the tasks shown depend on the viewer. */
export function useProjectPage(params: {
  actionId: number;
  isAuthenticated: boolean;
}) {
  const { actionId, isAuthenticated } = params;
  return useQuery({
    queryKey: ["projectPageFindOne", actionId, isAuthenticated],
    queryFn: ({ signal }) =>
      projectPageFindOne({
        path: { id: actionId },
        throwOnError: true,
        signal,
      }).then((res) => res.data),
    staleTime: 0,
  });
}

import { useQuery } from "@tanstack/react-query";
import { koraActionReviewOutput } from "../client";
import { queryKeys } from "./queryKeys";

/** The member's output for a Kora review action they completed. */
export function useKoraActionOutput(actionId: number) {
  const query = useQuery({
    queryKey: queryKeys.koraActionOutput(actionId),
    queryFn: () =>
      koraActionReviewOutput({
        path: { id: actionId },
        throwOnError: true,
      }).then((res) => res.data),
  });
  return { output: query.data?.output };
}

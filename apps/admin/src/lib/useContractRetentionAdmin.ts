import { analyticsGetContractRetentionAdmin } from "@alliance/shared/client";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { skipToken, useQuery } from "@tanstack/react-query";
import { keepPreviousUnlessFailed } from "./keepPreviousUnlessFailed";

export type ContractRetentionQuery = {
  startDate: string;
  endDate: string;
};

export const sameContractRetentionQuery = (
  left: ContractRetentionQuery,
  right: ContractRetentionQuery,
) => left.startDate === right.startDate && left.endDate === right.endDate;

export function useContractRetentionAdmin(
  query: ContractRetentionQuery | null,
) {
  return useQuery({
    queryKey: queryKeys.contractRetentionAdmin(query),
    queryFn:
      query === null
        ? skipToken
        : () =>
            analyticsGetContractRetentionAdmin({
              query,
              throwOnError: true,
            }).then((response) => response.data),
    placeholderData: keepPreviousUnlessFailed,
  });
}

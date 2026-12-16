import type { UseQueryResult } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { adminRefusalMessage } from "./adminRefusal";

export function useAppliedQuery<TInput, TData>(params: {
  useQueryFor: (applied: TInput | null) => UseQueryResult<TData>;
  loadErrorFallback: string;
  same?: (applied: TInput, next: TInput) => boolean;
}) {
  const { useQueryFor, loadErrorFallback, same = Object.is } = params;
  const [applied, setApplied] = useState<TInput | null>(null);
  const { data, isFetching, error, refetch } = useQueryFor(applied);

  const apply = useCallback(
    (value: TInput) => {
      if (applied !== null && same(applied, value)) void refetch();
      else setApplied(value);
    },
    [applied, refetch, same],
  );

  return {
    data: error ? undefined : data,
    loading: isFetching,
    loadError:
      error && !isFetching
        ? adminRefusalMessage(error, loadErrorFallback)
        : null,
    apply,
  };
}

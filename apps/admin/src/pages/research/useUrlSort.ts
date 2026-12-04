import { useCallback } from "react";
import { useSearchParams } from "react-router";
import { SortDirection } from "../../lib/koraParticipants";
import { SortDirection as TableSortDirection } from "../../ui/Table";

export type Sorting<C extends string> = { by: C; direction: SortDirection };

const PARAM = "sort";

const TABLE_DIRECTION: Record<SortDirection, TableSortDirection> = {
  [SortDirection.Asc]: TableSortDirection.Ascending,
  [SortDirection.Desc]: TableSortDirection.Descending,
};

/** `name` ascending, `-name` descending; anything else is the fallback. */
export function parseSort<C extends string, F extends Sorting<C> | null>(
  value: string | null,
  params: { columns: readonly C[]; fallback: F },
): Sorting<C> | F {
  if (!value) return params.fallback;
  const descending = value.startsWith("-");
  const column = descending ? value.slice(1) : value;
  const by = params.columns.find((c) => c === column);
  return by
    ? { by, direction: descending ? SortDirection.Desc : SortDirection.Asc }
    : params.fallback;
}

/**
 * Ascending, then descending; with no fallback column, a third click returns
 * to the list's own order.
 */
export function nextSort<C extends string>(
  current: Sorting<C> | null,
  params: { by: C; fallback: Sorting<C> | null },
): Sorting<C> | null {
  const { by, fallback } = params;
  if (current?.by !== by) return { by, direction: SortDirection.Asc };
  if (current.direction === SortDirection.Asc)
    return { by, direction: SortDirection.Desc };
  return fallback ? { by, direction: SortDirection.Asc } : null;
}

/** A table's sort, kept in `?sort=`; the fallback is the bare URL. */
export function useUrlSort<C extends string, F extends Sorting<C> | null>(
  columns: readonly C[],
  fallback: F,
): {
  sort: Sorting<C> | F;
  toggle: (by: C) => void;
  directionOf: (column: C) => TableSortDirection | null;
} {
  const [searchParams, setSearchParams] = useSearchParams();
  const sort = parseSort(searchParams.get(PARAM), { columns, fallback });
  const toggle = useCallback(
    (by: C) =>
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const sorting = nextSort(
            parseSort(prev.get(PARAM), { columns, fallback }),
            { by, fallback },
          );
          if (
            !sorting ||
            (sorting.by === fallback?.by &&
              sorting.direction === fallback.direction)
          ) {
            next.delete(PARAM);
          } else {
            next.set(
              PARAM,
              sorting.direction === SortDirection.Desc
                ? `-${sorting.by}`
                : sorting.by,
            );
          }
          return next;
        },
        { replace: true },
      ),
    [setSearchParams, columns, fallback],
  );
  const directionOf = (column: C) =>
    sort?.by === column ? TABLE_DIRECTION[sort.direction] : null;
  return { sort, toggle, directionOf };
}

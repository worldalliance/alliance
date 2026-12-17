import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useId, useState } from "react";

/** A copy of a page drawn to be looked at, such as the one beneath a next-task card. */
export enum DrawnCopy {
  /** Loads the member's values and drafts afresh, as the page itself does. */
  First = "first",
  /** Drawn again from what the first copy loaded, so it shows at once. */
  Repeat = "repeat",
}

/**
 * Set around a drawn copy of a page. What renders beneath restores the
 * member's drafts but saves nothing, marks nothing as seen and sends no
 * analytics.
 */
export const DrawnCopyContext = createContext<DrawnCopy | null>(null);

export const useDrawnCopy = () => useContext(DrawnCopyContext);

/**
 * Names this mount of a form in the keys of the queries it alone reads, so
 * each open form loads its own. Drawn copies share a name: the repeated one
 * mounts as the first goes, and takes over what that one loaded.
 */
export const useFormInstance = (): string => {
  const own = useId();
  return useDrawnCopy() === null ? own : "drawnCopy";
};

const KEPT = "keptForRepeat";
type KeptName = readonly (string | number)[];

/** Keeps `value` under `name` from a first copy, for its repeat to start from. Undefined keeps nothing. */
export function useKeepForRepeat(name: KeptName, value: unknown) {
  const first = useDrawnCopy() === DrawnCopy.First;
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!first || value === undefined) return;
    // Nothing observes it, so the default would drop it while the member
    // lingers on the card.
    queryClient.setQueryDefaults([KEPT], { gcTime: Infinity });
    queryClient.setQueryData([KEPT, ...name], value);
  }, [first, queryClient, value, name.join()]);
}

/** In a repeated copy, what the first kept under `name` as this one mounted. */
export function useKeptFromFirst<T>(name: KeptName): T | undefined {
  const repeat = useDrawnCopy() === DrawnCopy.Repeat;
  const queryClient = useQueryClient();
  const [kept] = useState(() =>
    repeat ? queryClient.getQueryData<T>([KEPT, ...name]) : undefined,
  );
  return kept;
}

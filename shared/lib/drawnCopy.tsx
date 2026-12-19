import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

/** A copy of a page drawn to be looked at, such as the one beneath a next-task card. */
export enum DrawnCopy {
  /** Loads the member's values and drafts afresh, as the page itself does. */
  First = "first",
  /** Mounts as the first copy goes, and shows what that one last drew. */
  Repeat = "repeat",
}

/**
 * Set around a drawn copy of a page. What renders beneath restores the
 * member's drafts but saves nothing, marks nothing as seen and sends no
 * analytics.
 */
export const DrawnCopyContext = createContext<DrawnCopy | null>(null);

/** Counts one more part still loading, until the returned cleanup runs. */
const LoadingPartsContext = createContext<(() => () => void) | null>(null);

/**
 * A drawn copy of `children`, a page. `onDrawn` hears whether the page has
 * drawn: false while any part of it says it is loading with
 * `useHoldsDrawnCopy`, and once it unmounts.
 */
export function DrawnPage({
  copy,
  onDrawn,
  children,
}: {
  copy: DrawnCopy;
  onDrawn?: (drawn: boolean) => void;
  children: ReactNode;
}) {
  const loadingParts = useRef(0);
  const [, setCounted] = useState(0);
  const hold = useCallback(() => {
    const count = (change: number) => {
      loadingParts.current += change;
      setCounted(loadingParts.current);
    };
    count(1);
    return () => count(-1);
  }, []);
  const onDrawnRef = useRef(onDrawn);
  onDrawnRef.current = onDrawn;
  // Layout effects run child first, so every part has been counted by now.
  useLayoutEffect(() => onDrawnRef.current?.(loadingParts.current === 0));
  useLayoutEffect(() => () => onDrawnRef.current?.(false), []);
  return (
    <DrawnCopyContext.Provider value={copy}>
      <LoadingPartsContext.Provider value={hold}>
        {children}
      </LoadingPartsContext.Provider>
    </DrawnCopyContext.Provider>
  );
}

/** Keeps the drawn copy this renders in, if any, from counting as drawn while `loading`. */
export function useHoldsDrawnCopy(loading: boolean) {
  const hold = useContext(LoadingPartsContext);
  useLayoutEffect(() => (loading ? hold?.() : undefined), [loading, hold]);
}

/** Keeps the drawn copy this renders in, if any, from counting as drawn. */
export function Undrawn({ children }: { children?: ReactNode }) {
  useHoldsDrawnCopy(true);
  return children;
}

export const useDrawnCopy = () => useContext(DrawnCopyContext);

/** What each mounted first copy last drew. */
const drawn = new Map<string, ReactNode>();

/** Draws `children`, and once they are `ready` keeps them, as last drawn in a first copy, for `DrawnOnce` of the same `name` in its repeat. */
export function KeepDrawn({
  name,
  ready,
  children,
}: {
  name: string;
  ready: boolean;
  children: ReactNode;
}) {
  const keeps = useDrawnCopy() === DrawnCopy.First && ready;
  useEffect(() => {
    if (keeps) drawn.set(name, children);
  }, [keeps, name, children]);
  useEffect(() => {
    if (!keeps) return;
    return () => void drawn.delete(name);
  }, [keeps, name]);
  return children;
}

/**
 * Draws `children`, whose drawing `KeepDrawn` keeps. A repeated copy shows what
 * was kept instead of mounting them, so nothing loads again and the page can't
 * differ from the one the member just saw.
 */
export function DrawnOnce({
  name,
  children,
}: {
  name: string;
  children: ReactNode;
}) {
  const repeat = useDrawnCopy() === DrawnCopy.Repeat;
  // Read as the first copy unmounts in the same commit, before its cleanup.
  const [kept] = useState(() => (repeat ? drawn.get(name) : undefined));
  return kept ?? children;
}

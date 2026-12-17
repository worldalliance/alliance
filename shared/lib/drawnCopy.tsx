import {
  createContext,
  useContext,
  useEffect,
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

import { createContext, useContext } from "react";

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

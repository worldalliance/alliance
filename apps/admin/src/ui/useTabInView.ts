import { type RefObject, useEffect } from "react";

const PEEK = 40;

/**
 * Keeps the current tab in view in a row that scrolls sideways, as the tab
 * changes and as the row's width does.
 */
export function useTabInView(
  ref: RefObject<HTMLElement | null>,
  value: string,
) {
  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    // Not scrollIntoView, which would scroll the page as well as the row. The
    // next tab is left peeking in, so the row reads as one that scrolls.
    const show = () => {
      const tab = row.querySelector<HTMLElement>('[aria-selected="true"]');
      if (!tab) return;
      const box = row.getBoundingClientRect();
      const at = tab.getBoundingClientRect();
      const peek = Math.max(0, Math.min(PEEK, (box.width - at.width) / 2));
      const before = at.left - box.left - peek;
      const after = at.right - box.right + peek;
      if (before < 0) row.scrollLeft += before;
      else if (after > 0) row.scrollLeft += Math.min(before, after);
    };
    show();
    const observer = new ResizeObserver(show);
    observer.observe(row);
    return () => observer.disconnect();
  }, [ref, value]);
}

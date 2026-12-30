import { type RefObject, useEffect, useState } from "react";
import { scrollBehavior } from "./kit/revealInPane";

/** How far a pane scrolls before the page's header goes, so a nudge keeps it. */
const START = 8;

/**
 * On a phone the builder is as tall as the screen's main region, below the
 * page's header, and scrolling down any pane scrolls that header away. Pulling
 * down at a pane's top brings it back, which the browser does by itself.
 * Returns the height, or null where `on` is false.
 */
export function useGivenWayHeader(
  root: RefObject<HTMLElement | null>,
  on: boolean,
): number | null {
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    const element = root.current;
    const main = element?.closest("main");
    if (!on || !element || !main) return;
    const measure = () => setHeight(main.clientHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(main);

    const last = new WeakMap<EventTarget, number>();
    const onScroll = ({ target }: Event) => {
      if (!(target instanceof HTMLElement)) return;
      const before = last.get(target) ?? 0;
      last.set(target, target.scrollTop);
      if (target.scrollTop <= Math.max(before, START)) return;
      const top = element.getBoundingClientRect().top;
      const offset = top - main.getBoundingClientRect().top;
      if (offset > 1)
        main.scrollBy({ top: offset, behavior: scrollBehavior() });
    };
    // Scroll events don't bubble, so this hears the panes' on the way down.
    element.addEventListener("scroll", onScroll, true);
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", onScroll, true);
    };
  }, [root, on]);
  return on ? height : null;
}

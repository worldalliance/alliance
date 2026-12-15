import { prefersReducedMotion } from "@alliance/sharedweb/lib/reducedMotion";
import { useCallback, useRef, type RefObject } from "react";
import { afterMotion, flowMotion, transition } from "./flowMotion";

/** Marks the element the flow grows out of, such as the homepage task card. */
export const TASK_FLOW_ORIGIN = "task-flow-origin";

const OPEN = "inset(0px round 0px)";

/** A clip-path that shows only the part of `panel` over `origin`. */
export function clipTo(
  panel: Element,
  origin: Element,
  corners = "6px",
): string {
  const p = panel.getBoundingClientRect();
  const o = origin.getBoundingClientRect();
  const px = (n: number) => `${Math.max(0, n)}px`;
  return `inset(${px(o.top - p.top)} ${px(p.right - o.right)} ${px(p.bottom - o.bottom)} ${px(o.left - p.left)} round ${corners})`;
}

/**
 * Grows the panel out of the task container it opened from, and shrinks it
 * back before it closes. `anchorRef` sits inside that container. While
 * `opensInPlace` is true the panel fades in where it stands instead, taking
 * over from another task's panel; opening resets it.
 */
export function useExpandingPanel(
  anchorRef: RefObject<HTMLElement | null>,
  opensInPlace?: RefObject<boolean>,
) {
  const panel = useRef<HTMLDivElement | null>(null);
  // StrictMode attaches a ref twice, so the element that took the flag keeps it.
  const openedInPlace = useRef<HTMLDivElement | null>(null);

  const origin = useCallback(
    () =>
      anchorRef.current?.closest(`.${TASK_FLOW_ORIGIN}`) ??
      anchorRef.current?.parentElement ??
      null,
    [anchorRef],
  );

  const panelRef = useCallback(
    (element: HTMLDivElement | null) => {
      panel.current = element;
      if (!element) return;
      if (opensInPlace?.current) {
        opensInPlace.current = false;
        openedInPlace.current = element;
      }
      const inPlace = openedInPlace.current === element;
      const from = inPlace ? null : origin();
      if ((!inPlace && !from) || prefersReducedMotion()) return;
      element.style.transition = "none";
      if (from) element.style.clipPath = clipTo(element, from);
      else element.style.opacity = "0";
      // Reading layout commits the starting value before the transition starts.
      element.getBoundingClientRect();
      if (inPlace) {
        element.style.transition = transition(flowMotion.recolor, "opacity");
        element.style.opacity = "1";
      } else {
        element.style.transition = transition(flowMotion.expand, "clip-path");
        element.style.clipPath = OPEN;
      }
    },
    [origin, opensInPlace],
  );

  const collapse = async () => {
    const element = panel.current;
    const to = origin();
    if (!element || !to || prefersReducedMotion()) return;
    element.style.transition = [
      transition(flowMotion.collapse, "clip-path"),
      transition(flowMotion.collapseFade, "opacity"),
    ].join(", ");
    element.style.clipPath = clipTo(element, to);
    element.style.opacity = "0";
    await afterMotion(flowMotion.collapse, flowMotion.collapseFade);
  };

  return { panel, panelRef, collapse };
}

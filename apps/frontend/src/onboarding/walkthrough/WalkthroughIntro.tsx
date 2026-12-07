import { cn } from "@alliance/shared/styles/util";
import { prefersReducedMotion } from "@alliance/sharedweb/lib/reducedMotion";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { DIALOGUE_SHADOW } from "./steps";

const SHRINK_MS = 700;

/** How long the panel waits for the task before giving way to the page. */
const HOLD_MAX_MS = 4000;

type Box = { top: number; left: number; width: number; height: number };

/** Where the onboarding panel sat as the member left it (`.ob-panel--full`). */
const PANEL_STYLE: CSSProperties = {
  top: "var(--ob-margin)",
  left: "var(--ob-margin)",
  width: "calc(100vw - 2 * var(--ob-margin))",
  height: "calc(100dvh - 2 * var(--ob-margin))",
  borderRadius: "var(--ob-radius)",
};

/**
 * The onboarding panel, picked up where the member left it, held over a white
 * page until the task shows, then shrunk into the tour's box at `target`.
 */
export function WalkthroughIntro({
  target,
  onDone,
}: {
  /** The tour's box, once the task it points at has shown. */
  target: Box | null;
  onDone: () => void;
}) {
  const [shrinking, setShrinking] = useState(false);
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onDone();
  };

  useEffect(() => {
    if (target) return;
    const giveUp = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      onDone();
    }, HOLD_MAX_MS);
    return () => window.clearTimeout(giveUp);
  }, [target, onDone]);

  useEffect(() => {
    if (!target) return;
    if (prefersReducedMotion()) {
      if (!finished.current) {
        finished.current = true;
        onDone();
      }
      return;
    }
    // A frame on the panel's own box first, so the change is animated.
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setShrinking(true));
    });
    const fallback = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      onDone();
    }, SHRINK_MS + 100);
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
      window.clearTimeout(fallback);
    };
  }, [target, onDone]);

  const transition = {
    transitionDuration: `${SHRINK_MS}ms`,
    transitionTimingFunction: "var(--ob-swap)",
  };

  return (
    <div data-tour-intro className="pointer-events-auto absolute inset-0 z-20">
      <div
        className={cn(
          "absolute inset-0 bg-white transition-opacity",
          shrinking && "opacity-0",
        )}
        style={transition}
      />
      <div
        className={cn(
          "fixed bg-[var(--ob-navy)] transition-[top,left,width,height,border-radius]",
          shrinking && DIALOGUE_SHADOW,
        )}
        style={{
          ...transition,
          ...(shrinking && target
            ? { ...pixels(target), borderRadius: "0.75rem" }
            : PANEL_STYLE),
        }}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget) finish();
        }}
      />
    </div>
  );
}

const pixels = (box: Box): CSSProperties => ({
  top: box.top,
  left: box.left,
  width: box.width,
  height: box.height,
});

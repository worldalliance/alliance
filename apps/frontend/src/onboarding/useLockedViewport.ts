import { useEffect } from "react";

const TYPED_FIELD = "input, textarea, select";

/**
 * Keeps `html` from ever showing a scrollbar while a panel step is on screen,
 * and publishes how much of the viewport the on-screen keyboard is covering.
 * A panel that pads itself by that much keeps its own footer and fields in the
 * part of the page the member can actually see.
 */
export function useLockedViewport(locked: boolean) {
  useEffect(() => {
    if (!locked) return;
    const root = document.documentElement;
    root.classList.add("ob-locked");

    const viewport = window.visualViewport;
    let inset = 0;

    // Waits a frame for the panel to take its new padding, so the field is
    // centred in the space left above the keyboard.
    const revealFocusedField = () =>
      requestAnimationFrame(() => {
        const field = document.activeElement;
        if (field instanceof HTMLElement && field.matches(TYPED_FIELD)) {
          field.scrollIntoView({ block: "center" });
        }
      });

    const sync = () => {
      const covered = viewport
        ? Math.round(
            Math.max(
              window.innerHeight - viewport.height - viewport.offsetTop,
              0,
            ),
          )
        : 0;
      root.style.setProperty("--ob-keyboard-inset", `${covered}px`);
      // iOS scrolls the page itself to reveal a focused field rather than
      // shrinking it, which slides the panel out from under the viewport, so
      // the field is revealed inside the panel instead.
      if (window.scrollY !== 0) window.scrollTo(0, 0);
      if (covered > inset) revealFocusedField();
      inset = covered;
    };

    // Moving between fields while the keyboard stays up resizes nothing.
    const onFocusIn = () => {
      if (inset > 0) revealFocusedField();
    };

    sync();
    viewport?.addEventListener("resize", sync);
    viewport?.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    document.addEventListener("focusin", onFocusIn);

    return () => {
      root.classList.remove("ob-locked");
      root.style.removeProperty("--ob-keyboard-inset");
      viewport?.removeEventListener("resize", sync);
      viewport?.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [locked]);
}

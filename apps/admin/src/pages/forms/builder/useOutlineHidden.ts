import { useMediaQuery } from "@alliance/sharedweb/lib/useMediaQuery";
import { useState } from "react";

const KEY = "builder.outlineHidden";

/** Below this the outline starts hidden, so the canvas keeps a member's width. */
const NARROW = "(max-width: 1023px)";

/** On a phone the outline is one of the panes the Workspace switches between, so there is nothing to hide. */
const PHONE = "(width < 48rem)";

function storedHidden(): boolean {
  const stored = localStorage.getItem(KEY);
  if (stored !== null) return stored === "true";
  return window.matchMedia(NARROW).matches;
}

/** Whether the outline pane is hidden, remembered in this browser. */
export function useOutlineHidden() {
  const [hidden, setHidden] = useState(storedHidden);
  const collapsible = !useMediaQuery(PHONE);
  return {
    hidden: collapsible && hidden,
    collapsible,
    toggle: () => {
      localStorage.setItem(KEY, String(!hidden));
      setHidden(!hidden);
    },
  };
}

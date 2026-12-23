import { cn } from "@alliance/shared/styles/util";
import { zIndex } from "@alliance/sharedweb/ui/zIndex";
import { Dialog } from "@base-ui/react/dialog";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import {
  useImmersiveNavbar,
  type ImmersiveTone,
} from "../../lib/NavbarOptionsContext";
import { afterMotion, flowMotion } from "./flowMotion";
import { useExpandingPanel } from "./useExpandingPanel";

/** Opens a `FlowPanel` out of the element around `anchorRef`, and closes it back into it. */
export function useFlowPanel({
  shown,
  tone,
}: {
  shown: boolean;
  tone: ImmersiveTone;
}) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const { panel, panelRef, collapse } = useExpandingPanel(anchorRef);
  const [navReleased, setNavReleased] = useState(false);
  useImmersiveNavbar({
    immersive: shown && !navReleased,
    panelUp: shown,
    tone,
  });
  /** Plays the closing motion, then calls `hide`, which unmounts the panel. */
  const leave = async (hide: () => void) => {
    // The nav widens before the panel shrinks, so the panel shrinks into the
    // card where it will rest, and completing the task, which re-renders the
    // page behind, can't stall the nav's width transition.
    setNavReleased(true);
    await afterMotion(flowMotion.nav, flowMotion.fade);
    await collapse();
    setNavReleased(false);
    hide();
  };
  return { anchorRef, panel, panelRef, leave };
}

/** The full-screen panel beside the collapsed nav that a task opens in. */
export default function FlowPanel({
  shown,
  panel,
  panelRef,
  onEscape,
  children,
}: {
  shown: boolean;
  panel: RefObject<HTMLDivElement | null>;
  panelRef: (element: HTMLDivElement | null) => void;
  onEscape: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog.Root
      open={shown}
      modal={false}
      onOpenChange={(open, details) => {
        // The nav stays usable beside the flow, so only Escape dismisses it.
        if (
          open ||
          details.reason !== "escape-key" ||
          details.event.defaultPrevented
        ) {
          return;
        }
        onEscape();
      }}
    >
      <Dialog.Portal>
        <Dialog.Popup
          ref={panelRef}
          initialFocus={panel}
          className={cn(
            zIndex.drawer,
            "fixed inset-0 top-[calc(var(--site-nav-height)+var(--impersonation-bar-height))] flex flex-col bg-white outline-none md:top-[calc(var(--navbar-top-bar-height)+var(--site-nav-height))] md:left-[var(--nav-width)]",
          )}
        >
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

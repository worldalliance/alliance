import { cn } from "@alliance/shared/styles/util";
import { zIndex } from "@alliance/sharedweb/ui/zIndex";
import { Dialog } from "@base-ui/react/dialog";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { matchPath } from "react-router";
import { useImmersiveNavbar } from "../../lib/NavbarOptionsContext";
import { afterMotion, flowMotion } from "./flowMotion";
import { useExpandingPanel } from "./useExpandingPanel";

export const isTaskPage = (path: string, actionId: number) =>
  matchPath("/actions/:id", path)?.params.id === String(actionId);

/** Opens a `FlowPanel` out of the element around `anchorRef`, and closes it back into it. */
export function useFlowPanel({
  shown,
  opensInPlace,
}: {
  shown: boolean;
  /** From `useReopenLeftTask`: whether the panel opens in place of another task's. */
  opensInPlace: RefObject<boolean>;
}) {
  const anchorRef = useRef<HTMLDivElement>(null);
  const { panel, panelRef, collapse } = useExpandingPanel(
    anchorRef,
    opensInPlace,
  );
  const [navReleased, setNavReleased] = useState(false);
  useImmersiveNavbar({
    immersive: shown && !navReleased,
    panelUp: shown,
  });
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  /**
   * Plays the closing motion, calls `hide`, which unmounts the panel, and goes
   * where `then` leads unless the member has gone elsewhere meanwhile.
   */
  const leave = async ({
    hide,
    then,
  }: {
    hide: () => void;
    then?: () => void;
  }) => {
    // The nav widens before the panel shrinks, so the panel shrinks into the
    // card where it will rest, and completing the task, which re-renders the
    // page behind, can't stall the nav's width transition.
    setNavReleased(true);
    await afterMotion(flowMotion.nav, flowMotion.fade);
    await collapse();
    setNavReleased(false);
    hide();
    if (mounted.current) then?.();
  };
  return { anchorRef, panel, panelRef, leave };
}

export const FLOW_PANEL_PLACEMENT =
  "fixed inset-0 top-[calc(var(--site-nav-height)+var(--impersonation-bar-height))] md:top-[calc(var(--navbar-top-bar-height)+var(--site-nav-height))] md:left-[var(--nav-width)]";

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
            FLOW_PANEL_PLACEMENT,
            "flex flex-col bg-white outline-none",
            // Clear beneath a screen that sweeps away to reveal the page under it.
            "has-data-reveals-below:bg-transparent",
            // Stays mounted a moment after closing, over a page that has moved on.
            !shown && "invisible",
          )}
        >
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import {
  useContinueCover,
  useHeldContinuation,
  useHeldHome,
  useHomeCover,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { cn } from "@alliance/shared/styles/util";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { zIndex } from "@alliance/sharedweb/ui/zIndex";
import { createPortal } from "react-dom";
import { href, useLocation } from "react-router";
import { useImmersiveNavbar } from "../../lib/NavbarOptionsContext";
import { flowMotion } from "./flowMotion";
import { FLOW_PANEL_PLACEMENT, isTaskPage } from "./FlowPanel";
import TaskFlowPreview from "./TaskFlowPreview";
import TasksHomePreview from "./TasksHomePreview";

// The next task's panel fades in over `recolor`, starting a frame or two after
// it opens, later on a busy page.
const HOLD_MS = flowMotion.recolor.durationMs * 2;

/**
 * Stands in for the flow panel while the member moves from a completed task
 * into the next one, until that task's flow opens in its place, or to their
 * tasks page, until it shows. It shows the page the completion screen's card
 * uncovered.
 */
export default function TaskFlowContinueCover() {
  const { actionId, leaving } = useHeldContinuation(HOLD_MS);
  const home = useHeldHome(HOLD_MS);
  if (actionId !== null) {
    return <Cover key={actionId} actionId={actionId} leaving={leaving} />;
  }
  return home.shown ? <HomeCover /> : null;
}

function HomeCover() {
  useHomeCover(useLocation().pathname === href("/tasks"));
  return createPortal(
    <div className={cn(zIndex.drawer, FLOW_PANEL_PLACEMENT)}>
      {/* The flow recorded its completion as it handed over to this cover. */}
      <TasksHomePreview copy={DrawnCopy.Repeat} completedActionId={null} />
    </div>,
    document.body,
  );
}

function Cover({ actionId, leaving }: { actionId: number; leaving: boolean }) {
  // Released in the commit the next panel claims them, since the last request wins.
  useImmersiveNavbar({
    immersive: !leaving,
    panelUp: !leaving,
  });
  const { pathname } = useLocation();
  const slow = useContinueCover({
    pathname,
    onTaskPage: isTaskPage(pathname, actionId),
  });
  return createPortal(
    <div className={cn(zIndex.drawer, FLOW_PANEL_PLACEMENT, "bg-white")}>
      <TaskFlowPreview copy={DrawnCopy.Repeat} actionId={actionId} />
      {slow && !leaving ? (
        <div className="absolute inset-0 flex items-center justify-center">
          <Spinner />
        </div>
      ) : null}
    </div>,
    document.body,
  );
}

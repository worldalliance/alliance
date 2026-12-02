import { KORA_REVIEW_PATH } from "@alliance/common/kora";
import type { ActionDto } from "@alliance/shared/client";
import { canCompleteAction } from "@alliance/shared/lib/actionUtils";
import { taskFlow } from "@alliance/shared/lib/copy";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { useMarkTaskCompleting } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { useKoraActionLabel } from "@alliance/shared/lib/useKoraActionLabel";
import { ArrowRight } from "lucide-react";
import { useRef, useState } from "react";
import { href, useNavigate } from "react-router";
import { ImmersiveTone } from "../lib/NavbarOptionsContext";
import KoraActionReview from "./KoraActionReview";
import FlowButton, { FlowButtonKind } from "./taskflow/FlowButton";
import FlowPanel, { useFlowPanel } from "./taskflow/FlowPanel";

/** The task panel of a Kora review action: the review opens in the same panel as a task form. */
export default function KoraActionTask({ action }: { action: ActionDto }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const closing = useRef(false);
  // The server completes the action once the last conversation is saved, with
  // the exit survey still open.
  useMarkTaskCompleting({ actionId: action.id, completing: open });
  const { anchorRef, panel, panelRef, leave } = useFlowPanel({
    shown: open,
    tone: ImmersiveTone.Plain,
  });
  const close = async (then?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    await leave(() => {
      closing.current = false;
      setOpen(false);
      then?.();
    });
  };
  const completed = action.viewer?.relation === "completed";
  const canBegin = !completed && canCompleteAction(action);
  const label = useKoraActionLabel({ actionId: action.id, enabled: canBegin });
  return (
    <div ref={anchorRef}>
      {completed ? (
        <>
          <p className="mb-4">{KORA_ACTION_COPY.continueNote}</p>
          <FlowButton
            kind={FlowButtonKind.Secondary}
            className="w-full"
            onClick={() => void navigate(KORA_REVIEW_PATH)}
            iconRight={ArrowRight}
          >
            {KORA_ACTION_COPY.reviewMore}
          </FlowButton>
        </>
      ) : canBegin ? (
        <FlowButton
          kind={FlowButtonKind.Primary}
          className="w-full"
          loading={label === null}
          onClick={() => setOpen(true)}
          iconRight={ArrowRight}
        >
          {label ?? taskFlow.begin}
        </FlowButton>
      ) : null}
      <FlowPanel
        shown={open}
        panel={panel}
        panelRef={panelRef}
        onEscape={() => void close()}
      >
        <KoraActionReview
          actionId={action.id}
          onClose={() => void close()}
          onViewTasks={() => void close(() => void navigate(href("/tasks")))}
        />
      </FlowPanel>
    </div>
  );
}

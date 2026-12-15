import type { ActionDto } from "@alliance/shared/client";
import { canCompleteAction } from "@alliance/shared/lib/actionUtils";
import { taskFlow } from "@alliance/shared/lib/copy";
import { useMarkTaskCompleting } from "@alliance/shared/lib/TaskFlowCompletionContext";
import {
  useReopenLeftTask,
  useTaskFlowReturn,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { useKoraActionLabel } from "@alliance/shared/lib/useKoraActionLabel";
import { useKoraActionWithdraw } from "@alliance/shared/lib/useKoraActionWithdraw";
import { useKoraReviewMore } from "@alliance/shared/lib/useKoraReviewMore";
import { useNextTask } from "@alliance/shared/lib/useNextTask";
import { ArrowRight } from "lucide-react";
import { useContext, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { href, useLocation, useNavigate } from "react-router";
import KoraActionOutput from "./KoraActionOutput";
import KoraActionReview from "./KoraActionReview";
import KoraReviewMoreButton from "./KoraReviewMoreButton";
import { CardMenuSlotContext } from "./taskflow/CardMenuSlot";
import FlowButton, { FlowButtonKind } from "./taskflow/FlowButton";
import FlowPanel, { isTaskPage, useFlowPanel } from "./taskflow/FlowPanel";
import { TaskFlowWithdrawMenu } from "./taskflow/TaskFlowHeader";

/** The task panel of a Kora review action: the review opens in the same panel as a task form. */
export default function KoraActionTask({
  action,
  onWithdrawn,
}: {
  action: ActionDto;
  /** Refetches the action once the member has withdrawn from it. */
  onWithdrawn: () => void;
}) {
  const navigate = useNavigate();
  const menuSlot = useContext(CardMenuSlotContext);
  const [open, setOpen] = useState(false);
  /** Whether the panel opens on the extra review "Review more transcripts" started. */
  const [extra, setExtra] = useState(false);
  const closing = useRef(false);
  // The server completes the action once the last conversation is saved, with
  // the exit survey still open.
  useMarkTaskCompleting({ actionId: action.id, completing: open && !extra });
  const begin = () => {
    setExtra(false);
    setOpen(true);
  };
  const { pathname } = useLocation();
  const completed = action.viewer?.relation === "completed";
  const canBegin = !completed && canCompleteAction(action);
  const label = useKoraActionLabel({ actionId: action.id, enabled: canBegin });
  const opensInPlace = useReopenLeftTask({
    actionId: action.id,
    onTaskPage: isTaskPage(pathname, action.id),
    ready: canBegin && label !== null,
    begin,
  });
  const { anchorRef, panel, panelRef, leave } = useFlowPanel({
    shown: open,
    opensInPlace,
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
  const { continueInto } = useTaskFlowReturn();
  const next = useNextTask({
    finishedActionId: action.id,
    loads: open,
    complete: open,
  });
  const more = useKoraReviewMore({
    actionId: action.id,
    enabled: completed,
    onStarted: () => {
      setExtra(true);
      setOpen(true);
    },
  });
  const withdrawal = useKoraActionWithdraw({
    actionId: action.id,
    onWithdrawn,
  });
  const withdrawMenu =
    canBegin && !open ? (
      <TaskFlowWithdrawMenu
        disabled={withdrawal.pending}
        onWithdraw={(choice) => void withdrawal.withdraw(choice)}
      />
    ) : null;
  return (
    <div ref={anchorRef}>
      {completed ? (
        <>
          <KoraActionOutput actionId={action.id} />
          <KoraReviewMoreButton
            more={more}
            kind={FlowButtonKind.Primary}
            className="mt-4"
          />
        </>
      ) : canBegin ? (
        <div className="flex gap-x-3">
          <FlowButton
            kind={FlowButtonKind.Primary}
            className="flex-1"
            loading={label === null}
            onClick={begin}
            iconRight={ArrowRight}
          >
            {label ?? taskFlow.begin}
          </FlowButton>
          {menuSlot === undefined ? withdrawMenu : null}
        </div>
      ) : null}
      {menuSlot && withdrawMenu && createPortal(withdrawMenu, menuSlot)}
      {withdrawal.error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {withdrawal.error}
        </p>
      )}
      <FlowPanel
        shown={open}
        panel={panel}
        panelRef={panelRef}
        onEscape={() => void close()}
      >
        <KoraActionReview
          key={extra ? "extra" : "action"}
          actionId={action.id}
          extra={extra}
          onClose={() => void close()}
          onViewTasks={() => void close(() => void navigate(href("/tasks")))}
          onWithdrawn={() => void close(onWithdrawn)}
          next={
            next && {
              ...next,
              // The panel stays up: a cover replaces it until the next task's flow opens.
              onOpen: () => {
                if (closing.current) return;
                continueInto(next.action.id);
                setOpen(false);
                void navigate(
                  href("/actions/:id", { id: String(next.action.id) }),
                );
              },
            }
          }
        />
      </FlowPanel>
    </div>
  );
}

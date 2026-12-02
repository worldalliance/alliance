import { KORA_REVIEW_PATH } from "@alliance/common/kora";
import type { ActionDto } from "@alliance/shared/client";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { koraActionBeginLabel } from "@alliance/shared/lib/useKoraActionStarted";
import {
  KoraTaskStep,
  useKoraActionTask,
} from "@alliance/shared/lib/useKoraActionTask";
import { ArrowRight } from "lucide-react";
import { useRef } from "react";
import { href, useNavigate } from "react-router";
import { ImmersiveTone } from "../lib/NavbarOptionsContext";
import KoraActionIntro from "./KoraActionIntro";
import KoraActionReview from "./KoraActionReview";
import FlowButton, { FlowButtonKind } from "./taskflow/FlowButton";
import FlowPanel, { useFlowPanel } from "./taskflow/FlowPanel";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import { TaskFlowPage, TaskFlowTitle } from "./taskflow/TaskFlowScreen";

/** The task panel of a Kora review action: its task form's pages, if it has one, then the review, in the same panel as a task form. */
export default function KoraActionTask({ action }: { action: ActionDto }) {
  const navigate = useNavigate();
  const task = useKoraActionTask(action);
  const { step, setStep, taskFormId, preview, completed, started } = task;
  const open = step !== null;
  const closing = useRef(false);
  const { anchorRef, panel, panelRef, leave } = useFlowPanel({
    shown: open,
    tone: ImmersiveTone.Plain,
  });
  const close = async (then?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    await leave(() => {
      closing.current = false;
      setStep(null);
      then?.();
    });
  };

  const renderStep = () => {
    switch (step) {
      case null:
        return null;
      case KoraTaskStep.Intro:
        return taskFormId === null ? null : (
          <KoraActionIntro
            action={action}
            taskFormId={taskFormId}
            onDone={() => setStep(KoraTaskStep.Review)}
            onClose={() => void close()}
          />
        );
      case KoraTaskStep.Review:
        return preview ? (
          <>
            <div className="pt-4">
              <TaskFlowHeader
                onClose={() => void close()}
                disabled={false}
                progressSaved={false}
                onWithdraw={null}
              />
            </div>
            <TaskFlowPage>
              <TaskFlowTitle>{KORA_ACTION_COPY.previewTitle}</TaskFlowTitle>
              <p className="text-base text-zinc-900">
                {KORA_ACTION_COPY.previewNote}
              </p>
            </TaskFlowPage>
          </>
        ) : (
          <KoraActionReview
            actionId={action.id}
            onClose={() => void close()}
            onViewTasks={() => void close(() => void navigate(href("/tasks")))}
          />
        );
      default:
        throw new Error(`unknown Kora task step: ${step satisfies never}`);
    }
  };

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
      ) : task.begins ? (
        <div className="flex flex-col gap-y-3">
          <FlowButton
            kind={FlowButtonKind.Primary}
            className="w-full"
            loading={task.startLoading}
            onClick={() => setStep(task.firstStep)}
            iconRight={ArrowRight}
          >
            {koraActionBeginLabel(started)}
          </FlowButton>
          {task.offersIntro ? (
            <FlowButton
              kind={FlowButtonKind.Secondary}
              className="w-full"
              onClick={() => setStep(KoraTaskStep.Intro)}
            >
              {KORA_ACTION_COPY.viewIntro}
            </FlowButton>
          ) : null}
        </div>
      ) : null}
      <FlowPanel
        shown={open}
        panel={panel}
        panelRef={panelRef}
        onEscape={() => void close()}
      >
        {renderStep()}
      </FlowPanel>
    </div>
  );
}

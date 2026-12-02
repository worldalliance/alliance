import { useEffect, useState } from "react";
import type { ActionDto } from "../client";
import {
  TaskFlowMode,
  UNSAVED_FLOW_POSITION,
  useTaskFlow,
  type TaskFlowFormState,
} from "../forms/useTaskFlow";
import { canCompleteAction } from "./actionUtils";
import { useMarkTaskCompleting } from "./TaskFlowCompletionContext";
import { useKoraActionStarted } from "./useKoraActionStarted";

export enum KoraTaskStep {
  Intro = "intro",
  Review = "review",
}

/**
 * Which step of a Kora review action's task is open, for web and mobile. The
 * task form's pages come first until the member has started the review; staff
 * previews always show them and never reach a real review.
 */
export function useKoraActionTask(action: ActionDto) {
  const [step, setStep] = useState<KoraTaskStep | null>(null);
  // The server completes the action once the last conversation is saved, with
  // the exit survey still open.
  useMarkTaskCompleting({ actionId: action.id, completing: step !== null });
  const preview = !!action.viewer?.staffPreview;
  const completed = action.viewer?.relation === "completed";
  const canBegin = !completed && !preview && canCompleteAction(action);
  const started = useKoraActionStarted({
    actionId: action.id,
    enabled: canBegin,
  });
  const { taskFormId } = action;
  return {
    step,
    setStep,
    taskFormId,
    preview,
    completed,
    started,
    /** Whether the card offers to open the task. */
    begins: canBegin || (preview && taskFormId !== null),
    startLoading: canBegin && started === null,
    firstStep:
      taskFormId !== null && (preview || !started)
        ? KoraTaskStep.Intro
        : KoraTaskStep.Review,
    offersIntro: !!started && taskFormId !== null,
  };
}

/** The intro pages' flow over the platform's read-only form state, opened on mount. */
export function useKoraIntroFlow(params: {
  actionId: number;
  form: TaskFlowFormState;
  onDone: () => void;
  onClose: () => void;
}) {
  const flow = useTaskFlow({
    actionId: params.actionId,
    mode: TaskFlowMode.Intro,
    form: params.form,
    position: UNSAVED_FLOW_POSITION,
    onExit: params.onClose,
    onIntroEnd: params.onDone,
  });
  const { begin } = flow;
  useEffect(begin, []);
  return flow;
}

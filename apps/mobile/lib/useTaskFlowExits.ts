import { useTaskFlowReturn } from "@alliance/shared/lib/TaskFlowReturnContext";
import { router, usePathname } from "expo-router";
import { useCallback, useRef } from "react";

/** Where closing, withdrawing from and moving on from a task form's flow lead, its completion screen included. */
export function useTaskFlowExits(params: {
  /** Whether the flow shows its completion screen. */
  complete: boolean;
  /** Records the completion as that screen closes; null when the flow records nothing. */
  onComplete: (() => void) | null;
  /** Animates the flow closed, then calls `then`; does nothing while it is already closing or a submit or withdrawal is in flight. */
  close: (then: () => void) => Promise<void>;
  /** Closes the flow at once, where a cover takes over from it. */
  closeNow: () => void;
  isClosing: () => boolean;
}) {
  const { complete, onComplete, close, closeNow, isClosing } = params;
  const { continueInto, continueHome } = useTaskFlowReturn();
  const pathname = usePathname();
  // A flow the member swiped into from the last task's completion screen
  // closes back to their tasks, not to a task page they never saw.
  const continued = useRef(false);
  const takeContinued = useCallback(() => {
    const was = continued.current;
    continued.current = false;
    return was;
  }, []);
  const finish = (then?: () => void) =>
    close(() => {
      onComplete?.();
      then?.();
    });
  return {
    /** Call as the flow opens from another task's next-task card. */
    onContinued: () => {
      continued.current = true;
    },
    /** Whether the flow was opened so, asked once as it closes. */
    takeContinued,
    /** The X, Android's back button, and Back on the first screen. */
    dismiss: () =>
      close(() => {
        const goesHome = takeContinued();
        if (complete) onComplete?.();
        if (goesHome) router.dismissTo("/");
      }),
    finish,
    /** Call once the member's withdrawal has gone through or been refused, which the task's own page says. */
    onWithdrawal: (withdrawn: boolean) => {
      closeNow();
      if (takeContinued() && withdrawn) router.dismissTo("/");
    },
    openTask: (actionId: number) => {
      if (isClosing()) return;
      continueInto(actionId);
      closeNow();
      onComplete?.();
      router.push(`/actions/${actionId}`);
    },
    goHome: () => {
      if (isClosing()) return;
      continueHome();
      closeNow();
      onComplete?.();
      if (pathname !== "/") router.dismissTo("/");
    },
  };
}

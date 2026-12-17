import { useTaskFlowReturn } from "@alliance/shared/lib/TaskFlowReturnContext";
import { router, usePathname } from "expo-router";
import { useRef } from "react";

/** Where each way out of a task form's flow leads, its completion screen's included. */
export function useTaskFlowExits(params: {
  /** Whether the flow shows its completion screen. */
  complete: boolean;
  /** Records the completion as that screen closes; null when the flow records nothing. */
  onComplete: (() => void) | null;
  /** Animates the flow closed, then calls `then`; does nothing while it is already closing. */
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
  const takeWayBack = () => {
    const goesHome = continued.current;
    continued.current = false;
    return goesHome ? () => router.dismissTo("/") : undefined;
  };
  const finish = (then?: () => void) =>
    close(() => {
      continued.current = false;
      onComplete?.();
      then?.();
    });
  return {
    /** Call as the flow opens from another task's next-task card. */
    onContinued: () => {
      continued.current = true;
    },
    /** The X, Android's back button, and Back on the first screen. */
    dismiss: () =>
      close(() => {
        const goBack = takeWayBack();
        if (complete) onComplete?.();
        goBack?.();
      }),
    finish,
    /** Call once the member's withdrawal has gone through or been refused, which the task's own page says. */
    onWithdrawal: (withdrawn: boolean) => {
      closeNow();
      const goBack = takeWayBack();
      if (withdrawn) goBack?.();
    },
    openTask: (actionId: number) => {
      if (isClosing()) return;
      continued.current = false;
      continueInto(actionId);
      closeNow();
      onComplete?.();
      router.push(`/actions/${actionId}`);
    },
    goHome: () => {
      if (isClosing()) return;
      continued.current = false;
      continueHome();
      closeNow();
      onComplete?.();
      if (pathname !== "/") router.dismissTo("/");
    },
  };
}

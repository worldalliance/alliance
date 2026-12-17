import {
  FORM_ALREADY_SUBMITTED,
  MEMBER_ACTION_DEADLINE_PASSED,
} from "@alliance/common/actionActivity";
import { GENERIC_FAILURE } from "@alliance/common/errorMessage";
import { R } from "@alliance/common/result";
import { useCallback, useState } from "react";
import type { ActionDto, FormResponseDto, SubmitFormDto } from "../client";
import type { SubmitResult } from "../forms/formulaChoices";
import { useTaskFormSubmission } from "./useTaskFormSubmission";

export interface ActionTaskPanelPropsShared {
  action: ActionDto;
  onCompleteAction: () => boolean | void | Promise<boolean | void>;
  onOptOutAction: () => void;
  /** Called when the server refuses completion because the action's deadline passed. */
  onDeadlinePassed: () => void;
  disabled?: boolean;
  formResponse?: FormResponseDto;
  guestMode?: boolean;
}

/** A member's withdrawal from an action, as collected by the task form UI. */
export type ActionWithdrawal = {
  outOfTime: boolean;
  isMoral: boolean;
  reason: string;
  partialFormData: SubmitFormDto;
};

/** Withdraws the member, resolving to whether the server did. */
export type WithdrawFromAction = (
  withdrawal: ActionWithdrawal,
) => Promise<boolean>;

export function memberActionDeadlinePassed(result: SubmitResult): boolean {
  return (
    result.response.status === 403 &&
    result.error?.message === MEMBER_ACTION_DEADLINE_PASSED
  );
}

export function formAlreadySubmitted(result: SubmitResult): boolean {
  return (
    result.response.status === 400 &&
    result.error?.message === FORM_ALREADY_SUBMITTED
  );
}

export const useTaskFormHandlers = ({
  action,
  onCompleteAction,
  onOptOutAction,
}: Pick<ActionTaskPanelPropsShared, "onCompleteAction" | "onOptOutAction"> & {
  action: Pick<ActionDto, "id" | "taskFormId">;
}) => {
  const [actionError, setActionError] = useState<string | null>(null);
  const { optOut } = useTaskFormSubmission();

  const handleComplete = useCallback(() => {
    setActionError(null);
    return onCompleteAction();
  }, [onCompleteAction]);

  const handleAbandonAction: WithdrawFromAction = useCallback(
    async (withdrawal) => {
      const { outOfTime, isMoral, reason, partialFormData } = withdrawal;
      const request = await R.fromPromise(
        optOut(action.taskFormId!, {
          actionId: action.id,
          reason,
          outOfTime,
          isMoral,
          partialFormData,
        }),
      );
      if (!request.ok || request.value.error) {
        setActionError(GENERIC_FAILURE);
        return false;
      }
      setActionError(null);
      onOptOutAction();
      return true;
    },
    [action, onOptOutAction, optOut],
  );

  return {
    handleComplete,
    handleAbandonAction,
    actionError,
  };
};

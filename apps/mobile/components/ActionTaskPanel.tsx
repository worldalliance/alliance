import { AnalyticsEvent } from "@alliance/common/analytics";
import {
  ActionTaskPanelPropsShared,
  useTaskFormHandlers,
} from "@alliance/shared/lib/actionTaskPanel";
import { captureEvent } from "@alliance/shared/lib/analytics";
import { noop } from "@alliance/shared/lib/constants";
import { useCallback } from "react";
import { View } from "react-native";
import ActionTaskPanelForm from "./ActionTaskPanelForm";
import KoraActionTask from "./KoraActionTask";
import InlineError from "./system/InlineError";

export type ActionTaskPanelProps = ActionTaskPanelPropsShared & {
  onAlreadySubmitted: () => void;
};

const ActionTaskPanel = ({
  action,
  onCompleteAction,
  onOptOutAction,
  onDeadlinePassed,
  onAlreadySubmitted,
  disabled,
  formResponse,
}: ActionTaskPanelProps) => {
  const { handleComplete, actionError, handleAbandonAction } =
    useTaskFormHandlers({
      action,
      onCompleteAction,
      onOptOutAction,
    });

  // Contract signing actions cannot be withdrawn from.
  const onAbandonAction = action.isContractSigningAction
    ? undefined
    : handleAbandonAction;

  const handleFormStarted = useCallback(() => {
    captureEvent(AnalyticsEvent.FormStarted, {
      actionId: action.id,
      actionName: action.name,
    });
  }, [action]);

  switch (action.taskKind) {
    case "kora_review":
      return (
        <KoraActionTask
          key={action.id}
          action={action}
          onWithdrawn={onOptOutAction}
        />
      );
    case "form":
      break;
    default:
      action.taskKind satisfies never;
  }

  if ((disabled || formResponse) && action.taskFormId !== null) {
    return (
      <ActionTaskPanelForm
        taskFormId={action.taskFormId}
        onCompleteAction={null}
        onDeadlinePassed={noop}
        onAlreadySubmitted={noop}
        onFormStarted={handleFormStarted}
        onAbandonAction={onAbandonAction}
        action={action}
        disabled={true}
        formResponse={formResponse}
      />
    );
  }

  if (action.viewer?.staffPreview) {
    return action.taskFormId ? (
      <ActionTaskPanelForm
        taskFormId={action.taskFormId}
        onCompleteAction={null}
        onDeadlinePassed={noop}
        onAlreadySubmitted={noop}
        onFormStarted={noop}
        action={action}
        preview
      />
    ) : null;
  }

  if (action.taskFormId) {
    return (
      <View>
        <ActionTaskPanelForm
          taskFormId={action.taskFormId}
          onCompleteAction={handleComplete}
          onFormStarted={handleFormStarted}
          onAbandonAction={onAbandonAction}
          onDeadlinePassed={onDeadlinePassed}
          onAlreadySubmitted={onAlreadySubmitted}
          action={action}
          disabled={disabled}
        />
        <InlineError message={actionError} className="mt-2" />
      </View>
    );
  }

  return null;
};

export default ActionTaskPanel;

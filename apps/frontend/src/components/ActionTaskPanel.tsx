import { AnalyticsEvent } from "@alliance/common/analytics";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import {
  FormResponseDto,
  SubmitFormDto,
  UserActionRelation,
} from "@alliance/shared/client";
import {
  ActionTaskPanelPropsShared,
  useTaskFormHandlers,
} from "@alliance/shared/lib/actionTaskPanel";
import { canCompleteAction } from "@alliance/shared/lib/actionUtils";
import { captureEvent } from "@alliance/shared/lib/analytics";
import { noop } from "@alliance/shared/lib/constants";
import { PageVideoAutoplay } from "@alliance/shared/lib/useVideoAutoplay";
import FormRenderer from "@alliance/sharedweb/forms/FormRenderer";
import { useCallback, useMemo, type RefObject } from "react";
import ActionTaskPanelForm from "./ActionTaskPanelForm";
import KoraActionTask from "./KoraActionTask";

export type ActionTaskPanelProps = ActionTaskPanelPropsShared & {
  userRelation: UserActionRelation;
  missedDeadline?: boolean;
  card?: boolean;
  redirectOnComplete?: boolean;
  onFormSubmitted?: (formResponse: FormResponseDto) => void;
  forceRenderTask?: boolean;
  scrollContainerRef?: RefObject<HTMLElement | null>;
  staticTaskFormSchema?: FormSchema;
  staticTaskInitialPageIndex?: number;
  signupHref?: string;
};

const ActionTaskPanel: React.FC<ActionTaskPanelProps> = ({
  action,
  onCompleteAction,
  onOptOutAction,
  onDeadlinePassed,
  card = false,
  disabled = false,
  formResponse,
  guestMode = false,
  redirectOnComplete,
  onFormSubmitted,
  forceRenderTask = false,
  scrollContainerRef,
  staticTaskFormSchema,
  staticTaskInitialPageIndex,
  signupHref,
}: ActionTaskPanelProps) => {
  const handleCompleteAction = useCallback(async () => {
    const didSucceed = await onCompleteAction();
    if (didSucceed === false) {
      return false;
    }
    return true;
  }, [onCompleteAction]);

  const handleFormStarted = useCallback(() => {
    captureEvent(AnalyticsEvent.FormStarted, {
      actionId: action.id,
      actionName: action.name,
    });
  }, [action]);

  const { handleComplete, actionError, handleAbandonAction } =
    useTaskFormHandlers({
      action,
      onCompleteAction: handleCompleteAction,
      onOptOutAction,
    });

  // Contract signing actions cannot be withdrawn from.
  const onAbandonAction = action.isContractSigningAction
    ? undefined
    : handleAbandonAction;

  const handleStaticSubmit = useCallback(
    async (_data: SubmitFormDto): Promise<boolean> => {
      const didSucceed = await handleCompleteAction();
      return didSucceed !== false;
    },
    [handleCompleteAction],
  );

  const errorMessageNode = useMemo(() => {
    if (!actionError) {
      return null;
    }
    return (
      <p className="mt-2 text-sm text-red-600" role="alert">
        {actionError}
      </p>
    );
  }, [actionError]);

  switch (action.taskKind) {
    case "kora_review":
      return <KoraActionTask action={action} onWithdrawn={onOptOutAction} />;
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
        onFormStarted={handleFormStarted}
        onAbandonAction={onAbandonAction}
        card={card}
        action={action}
        disabled={true}
        formResponse={formResponse}
        onSubmitted={onFormSubmitted}
      />
    );
  }

  if (action.viewer?.staffPreview) {
    return action.taskFormId ? (
      <ActionTaskPanelForm
        taskFormId={action.taskFormId}
        onCompleteAction={null}
        onDeadlinePassed={noop}
        onFormStarted={noop}
        card={card}
        action={action}
        preview
      />
    ) : null;
  }

  const canSubmit = canCompleteAction(action) || forceRenderTask;

  let completionElement = null;
  if (staticTaskFormSchema) {
    completionElement = (
      <PageVideoAutoplay>
        <FormRenderer
          form={staticTaskFormSchema}
          id={action.taskFormId ?? action.id}
          formSnapshotId={0}
          actionId={action.id}
          onSubmit={canSubmit ? handleStaticSubmit : null}
          onFormStarted={handleFormStarted}
          renderFormAsCompleted={disabled || !canSubmit}
          scrollContainerRef={scrollContainerRef}
          initialPageIndex={staticTaskInitialPageIndex}
        />
      </PageVideoAutoplay>
    );
  }
  if (!completionElement && action.taskFormId) {
    completionElement = (
      <ActionTaskPanelForm
        publicAction={action.publicOnly || guestMode}
        taskFormId={action.taskFormId}
        onCompleteAction={canSubmit ? handleComplete : null}
        onFormStarted={handleFormStarted}
        onAbandonAction={onAbandonAction}
        onDeadlinePassed={onDeadlinePassed}
        card={card}
        action={action}
        redirectOnComplete={redirectOnComplete}
        onSubmitted={onFormSubmitted}
        disabled={disabled || !canSubmit}
        signupHref={signupHref}
      />
    );
  }
  if (!completionElement) {
    completionElement = <p>Couldn&apos;t load action contents</p>;
  }
  return (
    <>
      {completionElement}
      {errorMessageNode}
    </>
  );
};

export default ActionTaskPanel;

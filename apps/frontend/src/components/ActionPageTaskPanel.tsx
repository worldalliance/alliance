import { isActionShareable } from "@alliance/common/actionShare";
import { FormResponseDto, UserActionRelation } from "@alliance/shared/client";
import {
  ActionPageTaskPanelState,
  getActionPageTaskPanelState,
  isFormDisabledByState,
  shouldLoadCompletedTaskFormByState,
} from "@alliance/shared/lib/actionPageTaskPanel";
import { ActionTaskPanelPropsShared } from "@alliance/shared/lib/actionTaskPanel";
import {
  useCompletedTaskForm,
  useGuestTaskForm,
} from "@alliance/shared/lib/actionTaskPanelCompleted";
import {
  clipboardCopy,
  guestReferral,
  taskHeaders,
  type TitledCopy,
} from "@alliance/shared/lib/copy";
import { getNextEvent } from "@alliance/shared/lib/largeActionCard";
import { getCompletedShareableTextTemplate } from "@alliance/shared/lib/shareText";
import { useTaskForm } from "@alliance/shared/lib/useTaskForm";
import { CardStyle } from "@alliance/shared/styles/card";
import { cn } from "@alliance/shared/styles/util";
import Card from "@alliance/sharedweb/ui/Card";
import CheckIcon from "@alliance/sharedweb/ui/icons/CheckIcon";
import { ArrowRight, Link2 } from "lucide-react";
import { useEffect, useState } from "react";
import { isRouteErrorResponse, Link, useOutletContext } from "react-router";
import { Route } from "../../.react-router/types/src/components/+types/ActionPageTaskPanel";
import { useAuth } from "../lib/AuthContext";
import { useCopyActionShareText } from "../lib/actionShare";
import { isNonmemberOnPublicActionReferral } from "../lib/publicActionReferral";
import TaskTimeInfo from "../pages/app/TaskTimeInfo";
import ActionTaskPanel from "./ActionTaskPanel";
import AllianceSignupPitch from "./AllianceSignupPitch";
import ShareButton from "./ShareButton";
import StackedCard from "./system/StackedCard";
import { CardMenuSlotContext } from "./taskflow/CardMenuSlot";
import { TASK_FLOW_ORIGIN } from "./taskflow/useExpandingPanel";

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  console.error(error);
  let errorText: string | undefined = undefined;
  if (isRouteErrorResponse(error)) {
    errorText = error.statusText;
  } else if (error instanceof Error) {
    errorText = error.name;
  }
  return (
    <Card style={CardStyle.WhiteBorder}>
      <p className="text-red-500 text-center">
        Error loading task: {errorText}
      </p>
    </Card>
  );
}

export interface TaskPanelContext extends Omit<
  ActionTaskPanelPropsShared,
  "userRelation"
> {
  publicMode: boolean;
  /** An admin is trying out a form, from the form builder's link. */
  formPreview?: boolean;
  userRelation: UserActionRelation | null;
  referralCode?: string | null;
  sharePreviewFirstName?: string | null;
  showReferralTaskPanel?: boolean;
  referralPanelAnimationNonce?: number;
  onGuestCompletionChange?: (completed: boolean) => void;
}

const renderTitledHeader = (copy: TitledCopy, titleClassName?: string) => (
  <div>
    <p className={cn("font-medium", titleClassName)}>{copy.title}</p>
    <p className="text-zinc-500">{copy.description}</p>
  </div>
);

const scrollToPanel = (panel: HTMLDivElement | null) => panel?.scrollIntoView();

const taskPanelHeaderByState: Record<
  ActionPageTaskPanelState,
  React.ReactNode
> = {
  [ActionPageTaskPanelState.PublicOnlyAuthenticated]: (
    <p>{taskHeaders.actionPage.externalOnly}</p>
  ),
  [ActionPageTaskPanelState.PublicOnly]: null,
  [ActionPageTaskPanelState.NotAuthenticated]: (
    <p>
      <Link to="/login" className="text-green hover:underline">
        Log in
      </Link>{" "}
      to complete this task.
    </p>
  ),
  [ActionPageTaskPanelState.GuestRef]: null,
  [ActionPageTaskPanelState.GuestCompleted]: null,
  [ActionPageTaskPanelState.NotAssigned]: (
    <p>{taskHeaders.actionPage.notAssigned}</p>
  ),
  [ActionPageTaskPanelState.StaffPreview]: (
    <div>
      <p className="font-medium">{taskHeaders.staffPreview.title}</p>
      <p className="text-zinc-500">{taskHeaders.staffPreview.description}</p>
    </div>
  ),
  [ActionPageTaskPanelState.Completed]: null,
  [ActionPageTaskPanelState.Declined]: <p>{taskHeaders.actionPage.withdrew}</p>,
  [ActionPageTaskPanelState.MemberActionClosed]: (
    <p>{taskHeaders.actionPage.memberActionClosed}</p>
  ),
  [ActionPageTaskPanelState.DeadlineMissed]: (
    <p>{taskHeaders.actionPage.deadlinePassed.title}</p>
  ),
  [ActionPageTaskPanelState.MissingDataOrNotActive]: null,
  [ActionPageTaskPanelState.ShowTaskWithMissedDeadline]: renderTitledHeader(
    taskHeaders.actionPage.deadlinePassed,
  ),
  [ActionPageTaskPanelState.OnboardingSignContractFirst]: (
    <div className="flex flex-row justify-between items-center gap-x-2">
      <p>{taskHeaders.actionPage.onboardingSignContractFirst}</p>
      <Link to="/tasks" className="text-green flex items-center gap-x-2">
        Go back
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  ),
  [ActionPageTaskPanelState.Optional]: renderTitledHeader(
    taskHeaders.actionPage.optional,
    "text-sky-500",
  ),
  [ActionPageTaskPanelState.OptionalForViewer]: renderTitledHeader(
    taskHeaders.actionPage.optionalForViewer,
    "text-sky-500",
  ),
  [ActionPageTaskPanelState.OptionalForContractGap]: renderTitledHeader(
    taskHeaders.actionPage.optionalForContractGap,
    "text-sky-500",
  ),
  [ActionPageTaskPanelState.ShowTask]: null,
};

const bodyPaddingClasses = "p-4 sm:p-6";

const ActionPageTaskPanel = () => {
  const {
    userRelation,
    action,
    formPreview = false,
    referralCode,
    sharePreviewFirstName,
    showReferralTaskPanel = false,
    referralPanelAnimationNonce = 0,
    onGuestCompletionChange,
    ...panelHandlers
  } = useOutletContext<TaskPanelContext>();

  const { user, isAuthenticated, loading: userLoading } = useAuth();
  const [localGuestFormResponse, setLocalGuestFormResponse] =
    useState<FormResponseDto | null>(null);
  const [animateReferralPanel, setAnimateReferralPanel] = useState(false);
  const refCode = referralCode ?? null;
  const signupHref = refCode
    ? `/signup?ref=${encodeURIComponent(refCode)}`
    : undefined;

  const fetchedGuestFormResponse = useGuestTaskForm(action, !isAuthenticated);
  const guestFormResponse =
    localGuestFormResponse ?? fetchedGuestFormResponse ?? null;
  const hasGuestResponse = !isAuthenticated && !!guestFormResponse;

  const state = getActionPageTaskPanelState({
    action,
    contractSigned: user?.hasActiveContract ?? false,
    isAuthenticated,
    hasRefCode: !!refCode,
    hasGuestResponse,
  });
  const resolvedUserRelation = userRelation ?? "none";
  const guestCompleted = state === ActionPageTaskPanelState.GuestCompleted;
  const guestMode =
    !isAuthenticated &&
    !!refCode &&
    (state === ActionPageTaskPanelState.PublicOnly ||
      state === ActionPageTaskPanelState.GuestRef);
  const isNonmemberPublicReferralAction = isNonmemberOnPublicActionReferral({
    referralCode: refCode,
    isAuthenticated,
    userLoading,
  });
  const formDisabledByState = isFormDisabledByState(state);
  const formResponse = useCompletedTaskForm(
    action,
    shouldLoadCompletedTaskFormByState[state],
  );
  const effectiveFormResponse = guestFormResponse ?? formResponse ?? undefined;
  const isCompletedPanel =
    state === ActionPageTaskPanelState.Completed || guestCompleted;
  const { data: taskForm } = useTaskForm(action.taskFormId, {
    enabled: isCompletedPanel,
  });
  const shareTemplate = getCompletedShareableTextTemplate({
    schemaSnapshot: effectiveFormResponse?.schemaSnapshot as
      | Record<string, unknown>
      | undefined,
    currentSchema: taskForm?.schema as Record<string, unknown> | undefined,
  });

  const copyActionShareText = useCopyActionShareText();
  const handleShareCopy = () =>
    copyActionShareText({
      actionId: action.id,
      isAuthenticated,
      template: shareTemplate,
      formResponse: effectiveFormResponse,
      userName: user?.name,
    });
  const completedHeader = (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-x-3">
        <CheckIcon size={24} />
        <p>{taskHeaders.actionPage.completed}</p>
      </div>
      {isAuthenticated && isActionShareable(action) && (
        <ShareButton
          onClick={handleShareCopy}
          icon={Link2}
          label={clipboardCopy.share}
          copiedLabel={clipboardCopy.copiedToClipboard}
          className="text-zinc-500 hover:text-zinc-700"
          iconClassName="w-3.5 h-3.5 shrink-0"
          labelClassName="text-sm order-first"
        />
      )}
    </div>
  );

  let taskPanelHeader = taskPanelHeaderByState[state];
  if (formPreview) {
    taskPanelHeader = renderTitledHeader(taskHeaders.formPreview);
  } else if (isCompletedPanel) {
    taskPanelHeader = completedHeader;
  } else if (isNonmemberPublicReferralAction) {
    taskPanelHeader = null;
  }
  const [menuSlot, setMenuSlot] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      setLocalGuestFormResponse(null);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    onGuestCompletionChange?.(guestCompleted);
  }, [guestCompleted, onGuestCompletionChange]);

  useEffect(() => {
    if (!isNonmemberPublicReferralAction || referralPanelAnimationNonce === 0) {
      return;
    }

    setAnimateReferralPanel(true);
    const timeoutId = window.setTimeout(() => {
      setAnimateReferralPanel(false);
    }, 550);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isNonmemberPublicReferralAction, referralPanelAnimationNonce]);

  const renderStackedCard = (bottom: React.ReactNode) => (
    <div
      ref={formPreview ? scrollToPanel : undefined}
      className={cn("relative scroll-mt-24", TASK_FLOW_ORIGIN)}
    >
      <StackedCard
        top={taskPanelHeader}
        topCardStyle={CardStyle.WhiteBorder}
        topCardClassName={taskPanelHeader ? "border-b-0" : undefined}
        bottom={
          <>
            {isNonmemberPublicReferralAction &&
              showReferralTaskPanel &&
              signupHref && (
                <div className="-mx-4 -mt-4 mb-4 overflow-hidden sm:-mx-6 sm:-mt-6">
                  <div
                    className={`rounded-b-2xl rounded-t-none border-b border-zinc-200 bg-white px-4 py-5 sm:px-6 sm:py-6 ${
                      !guestCompleted && animateReferralPanel
                        ? "referral-panel-slide-in"
                        : ""
                    }`}
                  >
                    {guestCompleted ? (
                      <>
                        <p className="mt-1 text-base text-zinc-700">
                          {guestReferral.joinForMoreText}
                        </p>
                        <div className="mt-5">
                          <AllianceSignupPitch signupHref={signupHref} />
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-lg font-semibold leading-8 text-zinc-900">
                          {guestReferral.inviteToTryTask(
                            sharePreviewFirstName ??
                              guestReferral.defaultReferrerName,
                          )}
                        </p>
                        <p className="mt-3 text-base leading-7 text-zinc-700">
                          {guestReferral.allianceIntro}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}
            {action.publicOnly ? (
              bottom
            ) : (
              <>
                <div className="mb-4 flex items-start justify-between gap-x-4">
                  <TaskTimeInfo
                    action={action}
                    nextEvent={getNextEvent(action)}
                    absoluteDeadline
                  />
                  <div ref={setMenuSlot} className="empty:hidden" />
                </div>
                <CardMenuSlotContext.Provider value={menuSlot}>
                  {bottom}
                </CardMenuSlotContext.Provider>
              </>
            )}
          </>
        }
        bottomCardStyle={CardStyle.WhiteBorder}
        bottomCardClassName={cn(
          bodyPaddingClasses,
          taskPanelHeader && "border-t border-t-zinc-100",
        )}
      />
    </div>
  );

  switch (state) {
    case ActionPageTaskPanelState.Declined:
    case ActionPageTaskPanelState.Completed:
    case ActionPageTaskPanelState.GuestCompleted:
    case ActionPageTaskPanelState.PublicOnlyAuthenticated:
    case ActionPageTaskPanelState.NotAssigned:
    case ActionPageTaskPanelState.MemberActionClosed:
    case ActionPageTaskPanelState.DeadlineMissed:
    case ActionPageTaskPanelState.OnboardingSignContractFirst:
      return renderStackedCard(
        <ActionTaskPanel
          userRelation="none"
          action={action}
          {...panelHandlers}
          disabled
          formResponse={effectiveFormResponse}
        />,
      );
    case ActionPageTaskPanelState.NotAuthenticated:
    case ActionPageTaskPanelState.GuestRef:
    case ActionPageTaskPanelState.PublicOnly:
      return renderStackedCard(
        <ActionTaskPanel
          userRelation="none"
          action={action}
          {...panelHandlers}
          onCompleteAction={
            guestMode ? () => {} : panelHandlers.onCompleteAction
          }
          disabled={formDisabledByState}
          formResponse={effectiveFormResponse}
          guestMode={guestMode}
          signupHref={guestMode ? signupHref : undefined}
          forceRenderTask={guestMode || formDisabledByState}
          redirectOnComplete={!guestMode}
          onFormSubmitted={
            guestMode
              ? (response) => setLocalGuestFormResponse(response)
              : undefined
          }
        />,
      );
    case ActionPageTaskPanelState.MissingDataOrNotActive:
      return null;
    case ActionPageTaskPanelState.ShowTaskWithMissedDeadline:
      return renderStackedCard(
        <ActionTaskPanel
          action={action}
          userRelation={resolvedUserRelation}
          {...panelHandlers}
          missedDeadline
        />,
      );
    case ActionPageTaskPanelState.StaffPreview:
    case ActionPageTaskPanelState.Optional:
    case ActionPageTaskPanelState.OptionalForViewer:
    case ActionPageTaskPanelState.OptionalForContractGap:
    case ActionPageTaskPanelState.ShowTask:
      return renderStackedCard(
        <ActionTaskPanel
          action={action}
          userRelation={resolvedUserRelation}
          {...panelHandlers}
        />,
      );
    default:
      throw new Error(
        `Unknown action page task panel state: ${state satisfies never}`,
      );
  }
};

export default ActionPageTaskPanel;

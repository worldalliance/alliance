import { type FormSchema } from "@alliance/common/forms/form-schema";
import {
  type ActionDto,
  type FormResponseDto,
  type SubmitFormDto,
} from "@alliance/shared/client";
import { type DraftFetchState } from "@alliance/shared/forms/draftFetchState";
import {
  completionSubmission,
  usePostedSubmission,
} from "@alliance/shared/forms/postedOutput";
import { useFlowPosition } from "@alliance/shared/forms/useFlowPosition";
import { useOutputSharing } from "@alliance/shared/forms/useOutputSharing";
import {
  flowInputsSettled,
  FlowStage,
  TASK_FLOW_MODE_RULES,
  useTaskFlow,
  type TaskFlowMode,
} from "@alliance/shared/forms/useTaskFlow";
import { type WithdrawFromAction } from "@alliance/shared/lib/actionTaskPanel";
import { taskFlow } from "@alliance/shared/lib/copy";
import { useHoldsDrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { useMarkTaskCompleting } from "@alliance/shared/lib/TaskFlowCompletionContext";
import {
  useReopenLeftTask,
  useTaskFlowReturn,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { offerNext, useNextTask } from "@alliance/shared/lib/useNextTask";
import { cn } from "@alliance/shared/styles/util";
import { StickyAccordionTitles } from "@alliance/sharedweb/forms/accordionStyles";
import { formBlockedView } from "@alliance/sharedweb/forms/FormElements";
import { PhoneConfirmSlot } from "@alliance/sharedweb/forms/phoneConfirmSlot";
import { useWebFormState } from "@alliance/sharedweb/forms/useWebFormState";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { ArrowRight } from "lucide-react";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { href, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../lib/AuthContext";
import ProgressBar from "../system/ProgressBar";
import { CardMenuSlotContext } from "./CardMenuSlot";
import FlowButton, { FlowButtonKind } from "./FlowButton";
import { afterMotion, flowMotion, transition } from "./flowMotion";
import FlowPanel, { isTaskPage, useFlowPanel } from "./FlowPanel";
import { useFormPhoneConfirm } from "./formPhoneConfirm";
import { localFlowStorage } from "./localFlowStorage";
import TaskAnswersCard from "./TaskAnswersCard";
import TaskFlowComplete from "./TaskFlowComplete";
import TaskFlowHeader, {
  TaskFlowWithdrawMenu,
  type FlowWithdrawHandler,
} from "./TaskFlowHeader";
import TaskFlowScreen, {
  FLOW_COLUMN,
  TaskFlowPage,
  TaskFlowTitle,
} from "./TaskFlowScreen";
import TaskOutline from "./TaskOutline";

const PROGRESS_TRANSITION = transition(flowMotion.progress, "width");
const TASKS_PATH = href("/tasks");

type TaskFlowProps = {
  action: ActionDto;
  mode: TaskFlowMode;
  /** The submission a read-only flow shows. */
  completedFormResponse?: FormResponseDto;
  publicAction?: boolean;
  schema: FormSchema;
  formId: number;
  taskFormId: number;
  formSnapshotId: number;
  draftFormResponse: FormResponseDto | null | undefined;
  guestDraftFetch?: DraftFetchState;
  phDistinctId: string;
  sessionReplayUrl: string | undefined;
  /** The saved response, or null when the submit failed. */
  submitTaskForm: (data: SubmitFormDto) => Promise<FormResponseDto | null>;
  submitError: string | null;
  onCompleteAction: () => void;
  onFormStarted: () => void;
  onAbandonAction?: WithdrawFromAction;
  /** Where a guest's completion screen offers to sign up. */
  signupHref?: string;
};

/**
 * `onCompleteAction` runs only once the member leaves the completion screen
 * of a live flow, since completing the action unmounts this panel.
 */
export default function TaskFlow({
  action,
  mode,
  completedFormResponse,
  publicAction = false,
  schema,
  formId,
  taskFormId,
  formSnapshotId,
  draftFormResponse,
  guestDraftFetch,
  phDistinctId,
  sessionReplayUrl,
  submitTaskForm,
  submitError,
  onCompleteAction,
  onFormStarted,
  onAbandonAction,
  signupHref,
}: TaskFlowProps) {
  const { user, isAuthenticated, loading: userLoading } = useAuth();
  const menuSlot = useContext(CardMenuSlotContext);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { records, readOnly, withdraws } = TASK_FLOW_MODE_RULES[mode];
  const withdraw = withdraws && !publicAction ? onAbandonAction : undefined;

  // Leaving through the nav or the browser's Back unmounts the flow before
  // its buttons can complete the action, even while the submit is in flight.
  const completionPending = useRef(false);
  const submitInFlight = useRef(false);
  const unmounted = useRef(false);
  const onCompleteActionRef = useRef(onCompleteAction);
  onCompleteActionRef.current = onCompleteAction;
  const completeAction = useCallback(() => {
    if (!completionPending.current) return;
    completionPending.current = false;
    onCompleteActionRef.current();
  }, []);
  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
      completeAction();
    };
  }, [completeAction]);
  const [savedResponse, setSavedResponse] = useState<FormResponseDto | null>(
    null,
  );
  const submittedResponse = savedResponse ?? completedFormResponse ?? null;
  const submit = async (data: SubmitFormDto) => {
    submitInFlight.current = true;
    try {
      const saved = await submitTaskForm(data);
      if (saved) {
        setSavedResponse(saved);
        completionPending.current = true;
        if (unmounted.current) completeAction();
      }
      return saved !== null;
    } finally {
      submitInFlight.current = false;
    }
  };

  const form = useWebFormState({
    form: schema,
    id: formId,
    formSnapshotId,
    actionId: action.id,
    persistKey: records ? String(taskFormId) : null,
    userId: user?.id,
    user,
    userLoading,
    loadCurrentUserLocation: !!user && isAuthenticated,
    syncDraftToServer: records && isAuthenticated && !publicAction,
    draftFormResponse: records ? draftFormResponse : undefined,
    guestDraftFetch: records ? guestDraftFetch : undefined,
    renderFormAsCompleted: readOnly,
    completedFormResponse,
    phDistinctId,
    sessionReplayUrl,
    onFormStarted,
    onAbandonAction: withdraw,
    onSubmit: records ? submit : null,
    scrollContainerRef: scrollRef,
  });
  const completedSubmission = usePostedSubmission(
    completedFormResponse,
    form.randomizationKey,
  );
  const position = useFlowPosition({
    taskFormId,
    formSnapshotId,
    storage: localFlowStorage,
  });
  const flow = useTaskFlow({
    actionId: action.id,
    mode,
    form,
    position,
    onExit: () => void dismiss(),
  });
  useHoldsDrawnCopy(flow.outline === null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { leaveTask, continueInto, continueHome } = useTaskFlowReturn();

  // A flow the member swiped into from the last task's completion screen
  // closes back to their tasks, not to a task page they never saw.
  const continued = useRef(false);

  // Navigating away mid-task (the browser's Back, say) unmounts the flow.
  // Only the task's own page reopens it, as on mobile.
  const openRef = useRef(flow.open);
  openRef.current = flow.open;
  const mountedPathRef = useRef(pathname);
  useEffect(
    () => () => {
      const mountedPath = mountedPathRef.current;
      if (
        openRef.current &&
        !submitInFlight.current &&
        isTaskPage(mountedPath, action.id) &&
        window.location.pathname !== mountedPath
      ) {
        leaveTask({ actionId: action.id, continued: continued.current });
      }
    },
    [action.id, leaveTask],
  );

  const opensInPlace = useReopenLeftTask({
    actionId: action.id,
    onTaskPage: isTaskPage(pathname, action.id),
    ready: position.loaded && form.visibilitySettled,
    continueReady: flowInputsSettled(form),
    begin: flow.begin,
    onContinued: () => {
      continued.current = true;
    },
  });

  const closing = useRef(false);
  const [recoloring, setRecoloring] = useState(false);
  const shown = flow.stage !== FlowStage.Closed;
  const complete = flow.stage === FlowStage.Complete;
  const outputSharing = useOutputSharing({
    schema: form.schema,
    response: submittedResponse,
  });
  // A guest has no activity to share to.
  const sharing = isAuthenticated ? outputSharing : null;
  const { anchorRef, panel, panelRef, leave } = useFlowPanel({
    shown,
    opensInPlace,
  });
  const next = useNextTask({
    finishedActionId: action.id,
    loads: shown && isAuthenticated && records && !publicAction,
    complete,
  });

  // A submit that lands mid-close would complete the task behind a closed flow.
  const close = async (then?: () => void) => {
    if (closing.current || form.submitting) return;
    closing.current = true;
    if (complete) {
      setRecoloring(true);
      await afterMotion(flowMotion.recolor);
    }
    await leave({
      hide: () => {
        closing.current = false;
        continued.current = false;
        setRecoloring(false);
        flow.close();
        completeAction();
      },
      then,
    });
  };
  const goToTasks = () => void navigate(TASKS_PATH);
  const taskPath = href("/actions/:id", { id: String(action.id) });
  const goToTaskPage = () => void navigate(taskPath);
  const dismiss = () => close(continued.current ? goToTasks : undefined);
  // The panel stays up: a cover replaces it until the next task's flow opens.
  const continueToNext = (nextActionId: number) => {
    if (closing.current) return;
    continueInto(nextActionId);
    flow.close();
    completeAction();
    navigate(href("/actions/:id", { id: String(nextActionId) }));
  };

  // A cover shows the tasks page while this panel goes and the page changes.
  const continueToHome = () => {
    if (closing.current) return;
    continueHome();
    flow.close();
    completeAction();
    if (pathname !== TASKS_PATH) navigate(TASKS_PATH);
  };

  // The task's page shows the withdrawal, which unmounts this flow, only once
  // the flow has closed.
  const [withdrawing, setWithdrawing] = useState(false);
  useMarkTaskCompleting({ actionId: action.id, completing: withdrawing });
  // A refused withdrawal closes onto the task's page, which says so.
  const leaveWithdrawn = async (
    withdrawal: Parameters<FlowWithdrawHandler>[0],
  ) => {
    if (closing.current || form.submitting) return;
    closing.current = true;
    setWithdrawing(true);
    const withdrawn = await form.handleAbandon(withdrawal);
    closing.current = false;
    setWithdrawing(false);
    if (withdrawn) position.clear();
    if (unmounted.current) return;
    flow.close();
    if (withdrawn && continued.current) goToTasks();
    continued.current = false;
  };
  const onWithdraw: FlowWithdrawHandler | null = withdraw
    ? (withdrawal) => void leaveWithdrawn(withdrawal)
    : null;

  const confirmPhone = useFormPhoneConfirm();
  const blocked = formBlockedView(form);
  const renderStage = () => {
    if (blocked !== null && flow.stage !== FlowStage.Complete) {
      return (
        <TaskFlowPage>
          <TaskFlowTitle>{action.name}</TaskFlowTitle>
          {blocked}
        </TaskFlowPage>
      );
    }
    switch (flow.stage) {
      case FlowStage.Closed:
        return null;
      case FlowStage.Screens:
        if (!flow.screen) return null;
        return (
          <TaskFlowScreen
            key={flow.screenIndex}
            form={form}
            screen={flow.screen}
            nextReady={flow.nextReady}
            nextLabel={flow.nextLabel}
            nextIsLast={flow.nextIsLast}
            error={submitError}
            scrollRef={scrollRef}
            onBack={flow.back}
            onNext={() => void flow.next()}
          />
        );
      case FlowStage.Complete:
        return (
          <TaskFlowComplete
            schema={form.schema}
            submission={completionSubmission({
              saved: submittedResponse,
              form,
              unsaved: records
                ? null
                : { formId, answers: flow.submittedAnswers ?? {} },
            })}
            sharing={sharing}
            user={user}
            fading={recoloring}
            guest={!isAuthenticated}
            next={offerNext(next, continueToNext)}
            onClose={() => void dismiss()}
            actionId={action.id}
            onGoHome={continueToHome}
            taskPage={
              isTaskPage(pathname, action.id)
                ? { onPress: () => void close() }
                : { to: taskPath, onFollow: () => void close(goToTaskPage) }
            }
            invite={isAuthenticated ? { to: href("/invites") } : null}
            onSignUp={
              !isAuthenticated && signupHref ? () => navigate(signupHref) : null
            }
          />
        );
      default:
        throw new Error(`unknown flow stage: ${flow.stage satisfies never}`);
    }
  };

  const withdrawMenu =
    onWithdraw && flow.stage === FlowStage.Closed ? (
      <TaskFlowWithdrawMenu
        disabled={form.submitting}
        onWithdraw={onWithdraw}
      />
    ) : null;

  return (
    <div ref={anchorRef}>
      {flow.outline === null ? (
        <div className="flex justify-center">
          <Spinner />
        </div>
      ) : (
        <>
          {flow.outline.length > 1 ? (
            <TaskOutline
              steps={flow.outline}
              className={cn("mb-6", complete && "invisible")}
            />
          ) : null}
          <div className={cn("flex gap-x-3", complete && "invisible")}>
            <FlowButton
              kind={
                readOnly ? FlowButtonKind.Secondary : FlowButtonKind.Primary
              }
              className="flex-1"
              onClick={flow.begin}
              disabled={!position.loaded || form.submitting}
              iconRight={ArrowRight}
            >
              {flow.beginLabel}
            </FlowButton>
            {menuSlot === undefined ? withdrawMenu : null}
          </div>
        </>
      )}
      {menuSlot && withdrawMenu && createPortal(withdrawMenu, menuSlot)}
      {completedFormResponse ? (
        <TaskAnswersCard
          className="mt-4 border border-zinc-200"
          submission={completedSubmission}
          user={user}
          completedAt={completedFormResponse.createdAt}
        />
      ) : null}
      <FlowPanel
        shown={shown}
        panel={panel}
        panelRef={panelRef}
        onEscape={() => void dismiss()}
      >
        {flow.open ? (
          <>
            <div className={cn(FLOW_COLUMN, "pt-8")}>
              <ProgressBar
                progress={flow.progress}
                total={100}
                label={taskFlow.progress}
                fillTransition={PROGRESS_TRANSITION}
              />
            </div>
            <TaskFlowHeader
              onClose={() => void dismiss()}
              disabled={form.submitting}
              progressSaved={
                blocked === null && !form.saveFailed && flow.progressSaved
              }
              onWithdraw={blocked === null ? onWithdraw : null}
            />
          </>
        ) : null}
        <StickyAccordionTitles.Provider value>
          <PhoneConfirmSlot.Provider value={records ? confirmPhone : null}>
            {renderStage()}
          </PhoneConfirmSlot.Provider>
        </StickyAccordionTitles.Provider>
      </FlowPanel>
    </div>
  );
}

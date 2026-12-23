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
import {
  useFlowPosition,
  type FlowPositionStorage,
} from "@alliance/shared/forms/useFlowPosition";
import { usePrepareShareCard } from "@alliance/shared/forms/useShareCard";
import {
  FlowStage,
  TASK_FLOW_MODE_RULES,
  useTaskFlow,
  type TaskFlowMode,
} from "@alliance/shared/forms/useTaskFlow";
import { type ActionWithdrawal } from "@alliance/shared/lib/actionTaskPanel";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  useReopenLeftTask,
  useTaskFlowReturn,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { cn } from "@alliance/shared/styles/util";
import { StickyAccordionTitles } from "@alliance/sharedweb/forms/accordionStyles";
import { formBlockedView } from "@alliance/sharedweb/forms/FormElements";
import { PhoneConfirmSlot } from "@alliance/sharedweb/forms/phoneConfirmSlot";
import { useWebFormState } from "@alliance/sharedweb/forms/useWebFormState";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { ArrowRight } from "lucide-react";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { href, matchPath, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../lib/AuthContext";
import { ImmersiveTone } from "../../lib/NavbarOptionsContext";
import PhoneConfirm from "../phone/PhoneConfirm";
import ProgressBar from "../system/ProgressBar";
import { CardMenuSlotContext } from "./CardMenuSlot";
import FlowButton, { FlowButtonKind } from "./FlowButton";
import { afterMotion, flowMotion, transition } from "./flowMotion";
import FlowPanel, { useFlowPanel } from "./FlowPanel";
import TaskAnswersCard from "./TaskAnswersCard";
import TaskFlowComplete, {
  COMPLETION_TONE,
  CompletionPhase,
  useCompletionPhase,
} from "./TaskFlowComplete";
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

const isTaskPage = (path: string, actionId: number) =>
  matchPath("/actions/:id", path)?.params.id === String(actionId);

const localFlowStorage: FlowPositionStorage = {
  getItem: async (key) => window.localStorage.getItem(key),
  setItem: async (key, value) => window.localStorage.setItem(key, value),
  removeItem: async (key) => window.localStorage.removeItem(key),
};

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
  onAbandonAction?: (withdrawal: ActionWithdrawal) => void;
  /** Where a guest's completion screen offers to sign up. */
  signupHref?: string;
};

const confirmFormPhone = (phoneNumber: string) => (
  <PhoneConfirm
    phoneNumber={phoneNumber}
    unconfirmedNote="Confirm your number so we know it’s right."
  />
);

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
  const {
    user,
    isAuthenticated,
    isImpersonation,
    loading: userLoading,
  } = useAuth();
  const menuSlot = useContext(CardMenuSlotContext);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { records, readOnly, withdraws, sharesCard } =
    TASK_FLOW_MODE_RULES[mode];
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
    onExit: () => void close(),
  });
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { leaveTask } = useTaskFlowReturn();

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
        leaveTask(action.id);
      }
    },
    [action.id, leaveTask],
  );

  useReopenLeftTask({
    actionId: action.id,
    onTaskPage: isTaskPage(pathname, action.id),
    ready: position.loaded && form.visibilitySettled,
    begin: flow.begin,
  });

  const closing = useRef(false);
  const [recoloring, setRecoloring] = useState(false);
  const shown = flow.stage !== FlowStage.Closed;
  const complete = flow.stage === FlowStage.Complete;
  const shareCard =
    isAuthenticated && sharesCard && form.schema.shareCard
      ? { formId, card: form.schema.shareCard }
      : null;
  usePrepareShareCard({
    shareCard,
    filling: records && flow.stage === FlowStage.Screens,
  });
  const arrivalPhase = useCompletionPhase(complete);
  // The share card's text isn't legible on green.
  const completionPhase = shareCard ? CompletionPhase.Settled : arrivalPhase;
  const tone =
    complete && !recoloring
      ? COMPLETION_TONE[completionPhase]
      : ImmersiveTone.Plain;
  const { anchorRef, panel, panelRef, leave } = useFlowPanel({ shown, tone });

  // A submit that lands mid-close would complete the task behind a closed flow.
  const close = async (then?: () => void) => {
    if (closing.current || form.submitting) return;
    closing.current = true;
    if (complete) {
      setRecoloring(true);
      await afterMotion(flowMotion.recolor);
    }
    await leave(() => {
      closing.current = false;
      setRecoloring(false);
      flow.close();
      then?.();
    });
  };
  const finish = (then?: () => void) =>
    close(() => {
      completeAction();
      then?.();
    });

  const onWithdraw: FlowWithdrawHandler | null = withdraw
    ? (withdrawal) => {
        form.handleAbandon(withdrawal);
        position.clear();
        flow.close();
      }
    : null;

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
              saved: savedResponse,
              form,
              unsaved: records
                ? null
                : { formId, answers: flow.submittedAnswers ?? {} },
            })}
            user={user}
            phase={completionPhase}
            fading={recoloring}
            leavesToTasks={isAuthenticated}
            onClose={() =>
              void finish(
                isAuthenticated && pathname !== TASKS_PATH
                  ? () => navigate(TASKS_PATH)
                  : undefined,
              )
            }
            onInvite={
              isAuthenticated && !shareCard
                ? () => navigate(href("/invites"))
                : null
            }
            shareCard={shareCard}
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
              disabled={!position.loaded}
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
        onEscape={() =>
          void (flow.stage === FlowStage.Complete ? finish() : close())
        }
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
              onClose={() => void close()}
              disabled={form.submitting}
              progressSaved={
                blocked === null && !form.saveFailed && flow.progressSaved
              }
              onWithdraw={blocked === null ? onWithdraw : null}
            />
          </>
        ) : null}
        <StickyAccordionTitles.Provider value>
          <PhoneConfirmSlot.Provider
            value={
              records && isAuthenticated && !isImpersonation
                ? confirmFormPhone
                : null
            }
          >
            {renderStage()}
          </PhoneConfirmSlot.Provider>
        </StickyAccordionTitles.Provider>
      </FlowPanel>
    </div>
  );
}

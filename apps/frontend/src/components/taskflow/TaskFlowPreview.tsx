import { type ActionDto } from "@alliance/shared/client";
import { useFlowPosition } from "@alliance/shared/forms/useFlowPosition";
import { TaskFlowMode, useTaskFlow } from "@alliance/shared/forms/useTaskFlow";
import { useActionsQuery } from "@alliance/shared/lib/actionsListPage";
import { taskFlow } from "@alliance/shared/lib/copy";
import { koraIntroSeenKey } from "@alliance/shared/lib/koraIntro";
import {
  previewPosition,
  type TaskFlowSource,
  useReportReady,
  useTaskFlowSource,
} from "@alliance/shared/lib/useTaskFlowSource";
import { useTaskForm } from "@alliance/shared/lib/useTaskForm";
import { cn } from "@alliance/shared/styles/util";
import { StickyAccordionTitles } from "@alliance/sharedweb/forms/accordionStyles";
import { useWebFormState } from "@alliance/sharedweb/forms/useWebFormState";
import { Dialog } from "@base-ui/react/dialog";
import { useEffect, useRef } from "react";
import { useAuth } from "../../lib/AuthContext";
import KoraIntroGate from "../KoraActionIntro";
import KoraReviewLoading from "../KoraReviewLoading";
import ProgressBar from "../system/ProgressBar";
import { localFlowStorage } from "./localFlowStorage";
import TaskFlowHeader from "./TaskFlowHeader";
import TaskFlowScreen, { FLOW_COLUMN } from "./TaskFlowScreen";

const noop = () => {};

const blank = <div className="h-full bg-white" />;

/**
 * The screen the task `actionId` opens on, drawn by that task's own code and
 * laid out as its panel lays it out, so the panel opens over it without a
 * jump. Nothing in it responds, saves or is tracked. Blank until the task
 * loads.
 */
export default function TaskFlowPreview({
  actionId,
  onReady,
}: {
  actionId: number;
  /** Called once the first screen has drawn, or once it can't be. */
  onReady?: () => void;
}) {
  const { data: actions } = useActionsQuery({ enabled: true });
  const action = actions?.find((candidate) => candidate.id === actionId);
  useReportReady(actions !== undefined && !action, onReady);
  if (!action) return blank;
  switch (action.taskKind) {
    case "form":
      return <FormPreview action={action} onReady={onReady} />;
    case "kora_review":
      return <KoraReviewPreview actionId={actionId} onReady={onReady} />;
    default:
      action.taskKind satisfies never;
      return blank;
  }
}

function FormPreview({
  action,
  onReady,
}: {
  action: ActionDto;
  onReady?: () => void;
}) {
  const source = useTaskFlowSource(action.id);
  const form = useTaskForm(action.taskFormId);
  useReportReady(
    !source && (action.taskFormId === null || form.isError),
    onReady,
  );
  return source ? <FirstScreen source={source} onReady={onReady} /> : blank;
}

/**
 * What a Kora review opens on, through the review's own intro gate: its intro,
 * from the task's form or built in, until seen, else the review's loading
 * page. Its review isn't loaded, since loading one starts it.
 */
function KoraReviewPreview({
  actionId,
  onReady,
}: {
  actionId: number;
  onReady?: () => void;
}) {
  const userId = useAuth().user?.id;
  useReportReady(userId === undefined, onReady);
  if (userId === undefined) return blank;
  return (
    <div aria-hidden inert className="flex h-full flex-col bg-white">
      <KoraIntroGate
        seenKey={koraIntroSeenKey.member({ userId, actionId })}
        introActionId={actionId}
        acceptsCachedContext
        onKnown={onReady}
      >
        {() => <KoraReviewLoading onClose={noop} />}
      </KoraIntroGate>
    </div>
  );
}

function FirstScreen({
  source,
  onReady,
}: {
  source: TaskFlowSource;
  onReady?: () => void;
}) {
  const { action, schema, formId, taskFormId, formSnapshotId } = source;
  const { user, isAuthenticated, loading } = useAuth();
  const scrollRef = useRef<HTMLDivElement>(null);
  const form = useWebFormState({
    form: schema,
    id: formId,
    formSnapshotId,
    actionId: action.id,
    persistKey: null,
    userId: user?.id,
    user,
    userLoading: loading,
    loadCurrentUserLocation: !!user && isAuthenticated,
    acceptsCachedContext: true,
    onSubmit: null,
    scrollContainerRef: scrollRef,
  });
  const position = useFlowPosition({
    taskFormId,
    formSnapshotId,
    storage: localFlowStorage,
  });
  const flow = useTaskFlow({
    actionId: action.id,
    mode: TaskFlowMode.Live,
    form,
    position: previewPosition(position),
    onExit: noop,
  });
  const begun = useRef(false);
  const beginRef = useRef(flow.begin);
  beginRef.current = flow.begin;
  const ready = position.loaded && form.visibilitySettled;
  useEffect(() => {
    if (!ready || begun.current) return;
    begun.current = true;
    beginRef.current();
  }, [ready]);
  useReportReady(
    (ready && flow.screen !== null) || form.visibilityFailed,
    onReady,
  );

  return (
    <div aria-hidden inert className="flex h-full flex-col bg-white">
      <div className={cn(FLOW_COLUMN, "pt-8")}>
        <ProgressBar
          progress={flow.progress}
          total={100}
          label={taskFlow.progress}
        />
      </div>
      <TaskFlowHeader
        onClose={noop}
        disabled={false}
        progressSaved={false}
        onWithdraw={noop}
      />
      {flow.screen ? (
        // The screen's title is a dialog title: its own closed dialog keeps it
        // from naming the panel it shows over, and the cover has no other.
        <Dialog.Root open={false}>
          <StickyAccordionTitles.Provider value>
            <TaskFlowScreen
              form={form}
              screen={flow.screen}
              nextReady={flow.nextReady}
              nextLabel={flow.nextLabel}
              nextIsLast={flow.nextIsLast}
              error={null}
              scrollRef={scrollRef}
              onBack={noop}
              onNext={noop}
            />
          </StickyAccordionTitles.Provider>
        </Dialog.Root>
      ) : null}
    </div>
  );
}

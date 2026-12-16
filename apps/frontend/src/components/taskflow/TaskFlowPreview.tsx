import { type ActionDto } from "@alliance/shared/client";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  DrawnCopyContext,
  type DrawnCopy,
} from "@alliance/shared/lib/drawnCopy";
import { koraIntroSeenKey } from "@alliance/shared/lib/koraIntro";
import {
  useListedTask,
  usePreviewedFlow,
  useReportReady,
  useTaskFlowSource,
  type TaskFlowSource,
} from "@alliance/shared/lib/useTaskFlowSource";
import { cn } from "@alliance/shared/styles/util";
import { StickyAccordionTitles } from "@alliance/sharedweb/forms/accordionStyles";
import { useWebFormState } from "@alliance/sharedweb/forms/useWebFormState";
import { Dialog } from "@base-ui/react/dialog";
import { useRef } from "react";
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
 * jump. Nothing in it responds. Blank until the task loads.
 */
export default function TaskFlowPreview({
  copy,
  ...props
}: {
  copy: DrawnCopy;
  actionId: number;
  /** Called once the first screen has drawn, or once it can't be. */
  onReady?: () => void;
}) {
  return (
    <DrawnCopyContext.Provider value={copy}>
      <TaskPreview {...props} />
    </DrawnCopyContext.Provider>
  );
}

function TaskPreview({
  actionId,
  onReady,
}: {
  actionId: number;
  onReady?: () => void;
}) {
  const { action, missing } = useListedTask(actionId);
  useReportReady(missing, onReady);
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
  const { source, unavailable } = useTaskFlowSource(action);
  useReportReady(unavailable, onReady);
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
    persistKey: String(taskFormId),
    syncDraftToServer: isAuthenticated,
    userId: user?.id,
    user,
    userLoading: loading,
    loadCurrentUserLocation: !!user && isAuthenticated,
    onSubmit: null,
    scrollContainerRef: scrollRef,
  });
  const flow = usePreviewedFlow({
    source,
    form,
    storage: localFlowStorage,
    onReady,
  });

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

import { draftFetchState } from "@alliance/shared/forms/draftFetchState";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  DrawnOnce,
  KeepDrawn,
  Undrawn,
  type DrawnCopy,
} from "@alliance/shared/lib/drawnCopy";
import { koraIntroSeenKey } from "@alliance/shared/lib/koraIntro";
import { taskPageName, TaskPreview } from "@alliance/shared/lib/TaskPreview";
import { useLinkedGuestDraft } from "@alliance/shared/lib/useLinkedGuestDraft";
import {
  usePreviewedFlow,
  type TaskFlowSource,
} from "@alliance/shared/lib/useTaskFlowSource";
import { cn } from "@alliance/shared/styles/util";
import { StickyAccordionTitles } from "@alliance/sharedweb/forms/accordionStyles";
import { formBlockedView } from "@alliance/sharedweb/forms/FormElements";
import { PhoneConfirmSlot } from "@alliance/sharedweb/forms/phoneConfirmSlot";
import { useWebFormState } from "@alliance/sharedweb/forms/useWebFormState";
import { Dialog } from "@base-ui/react/dialog";
import { useRef } from "react";
import { useAuth } from "../../lib/AuthContext";
import KoraIntroGate, { koraPageName } from "../KoraActionIntro";
import KoraReviewLoading from "../KoraReviewLoading";
import ProgressBar from "../system/ProgressBar";
import { useFormPhoneConfirm } from "./formPhoneConfirm";
import { localFlowStorage } from "./localFlowStorage";
import TaskFlowHeader from "./TaskFlowHeader";
import TaskFlowScreen, {
  FLOW_COLUMN,
  TaskFlowPage,
  TaskFlowTitle,
} from "./TaskFlowScreen";

const noop = () => {};

const blank = <div className="h-full bg-white" />;

/**
 * The screen the task `actionId` opens on, drawn by that task's own code and
 * laid out as its panel lays it out, so the panel opens over it without a
 * jump. Nothing in it responds. Blank until the task loads.
 */
export default function TaskFlowPreview({
  copy,
  actionId,
  onDrawn,
}: {
  copy: DrawnCopy;
  actionId: number;
  /** Hears whether the first screen has drawn, which it never does when it can't be. */
  onDrawn?: (drawn: boolean) => void;
}) {
  return (
    <TaskPreview
      copy={copy}
      actionId={actionId}
      onDrawn={onDrawn}
      blank={blank}
      renderForm={(source) => <FirstScreen source={source} />}
      renderKoraReview={() => <KoraReviewPreview actionId={actionId} />}
    />
  );
}

/**
 * What a Kora review opens on, through the review's own intro gate: its intro,
 * from the task's form or built in, until seen, else the review's loading
 * page. Its review isn't loaded, since loading one starts it.
 */
function KoraReviewPreview({ actionId }: { actionId: number }) {
  const userId = useAuth().user?.id;
  if (userId === undefined) return <Undrawn>{blank}</Undrawn>;
  const pageName = koraPageName(actionId);
  return (
    <div aria-hidden inert className="flex h-full flex-col bg-white">
      <DrawnOnce name={pageName}>
        <KoraIntroGate
          seenKey={koraIntroSeenKey.member({ userId, actionId })}
          introActionId={actionId}
        >
          {({ open }) =>
            open ? null : (
              <KeepDrawn name={pageName} ready>
                <KoraReviewLoading onClose={noop} />
              </KeepDrawn>
            )
          }
        </KoraIntroGate>
      </DrawnOnce>
    </div>
  );
}

function FirstScreen({ source }: { source: TaskFlowSource }) {
  const { action, schema, formId, taskFormId, formSnapshotId } = source;
  const { user, isAuthenticated, loading } = useAuth();
  const guestDraft = useLinkedGuestDraft({
    taskFormId,
    actionId: action.id,
    enabled: isAuthenticated,
  });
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
    draftFormResponse: guestDraft.data,
    guestDraftFetch: isAuthenticated ? draftFetchState(guestDraft) : undefined,
    onSubmit: null,
    scrollContainerRef: scrollRef,
  });
  const { flow, drawn } = usePreviewedFlow({
    source,
    form,
    storage: localFlowStorage,
  });
  // A field that fills itself in as it mounts would keep the draft from being restored.
  const blocked = flow.open ? formBlockedView(form) : null;
  const confirmPhone = useFormPhoneConfirm();

  const page = (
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
        progressSaved={blocked === null && flow.progressSaved}
        onWithdraw={
          blocked === null && !action.isContractSigningAction ? noop : null
        }
      />
      {/* The page's title is a dialog title: its own closed dialog keeps it
          from naming the panel it shows over, and the cover has no other. */}
      <Dialog.Root open={false}>
        {blocked ? (
          <TaskFlowPage>
            <TaskFlowTitle>{action.name}</TaskFlowTitle>
            {blocked}
          </TaskFlowPage>
        ) : flow.open && flow.screen ? (
          <StickyAccordionTitles.Provider value>
            <PhoneConfirmSlot.Provider value={confirmPhone}>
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
            </PhoneConfirmSlot.Provider>
          </StickyAccordionTitles.Provider>
        ) : null}
      </Dialog.Root>
    </div>
  );
  return (
    <KeepDrawn name={taskPageName(action.id)} ready={drawn}>
      {page}
    </KeepDrawn>
  );
}

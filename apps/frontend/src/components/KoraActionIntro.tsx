import type { FormSchema } from "@alliance/common/forms/form-schema";
import type { ActionDto } from "@alliance/shared/client";
import { taskFlow } from "@alliance/shared/lib/copy";
import { useKoraIntroFlow } from "@alliance/shared/lib/useKoraActionTask";
import { useTaskForm } from "@alliance/shared/lib/useTaskForm";
import { parseStoredFormSchema } from "@alliance/shared/parsed-dtos";
import { cn } from "@alliance/shared/styles/util";
import { formBlockedView } from "@alliance/sharedweb/forms/FormElements";
import { useWebFormState } from "@alliance/sharedweb/forms/useWebFormState";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { useRef, type ReactNode } from "react";
import { useAuth } from "../lib/AuthContext";
import ProgressBar from "./system/ProgressBar";
import { flowMotion, transition } from "./taskflow/flowMotion";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import TaskFlowScreen, {
  FLOW_COLUMN,
  TaskFlowPage,
  TaskFlowTitle,
} from "./taskflow/TaskFlowScreen";

const PROGRESS_TRANSITION = transition(flowMotion.progress, "width");

type IntroProps = {
  action: ActionDto;
  onDone: () => void;
  onClose: () => void;
};

/** A Kora review action's task form, shown as information pages ahead of the review. */
export default function KoraActionIntro({
  taskFormId,
  ...props
}: IntroProps & { taskFormId: number }) {
  const { data: form, error, isPending } = useTaskForm(taskFormId);
  const schema = form ? parseStoredFormSchema(form.schema) : null;
  if (form && schema) {
    return (
      <IntroScreens
        {...props}
        schema={schema}
        formId={form.id}
        formSnapshotId={form.formSnapshotId}
      />
    );
  }
  const page = (children: ReactNode) => (
    <>
      <div className="pt-4">
        <TaskFlowHeader
          onClose={props.onClose}
          disabled={false}
          progressSaved={false}
          onWithdraw={null}
        />
      </div>
      <TaskFlowPage>{children}</TaskFlowPage>
    </>
  );
  if (isPending) {
    return page(
      <div className={cn(FLOW_COLUMN, "flex justify-center py-12")}>
        <Spinner />
      </div>,
    );
  }
  return page(
    <p role="alert" className="text-red-500">
      {error?.message ?? taskFlow.formLoadFailed}
    </p>,
  );
}

function IntroScreens({
  action,
  schema,
  formId,
  formSnapshotId,
  onDone,
  onClose,
}: IntroProps & {
  schema: FormSchema;
  formId: number;
  formSnapshotId: number;
}) {
  const { user, loading: userLoading } = useAuth();
  const scrollRef = useRef<HTMLDivElement>(null);
  const form = useWebFormState({
    form: schema,
    id: formId,
    formSnapshotId,
    actionId: action.id,
    persistKey: null,
    userId: user?.id,
    user,
    userLoading,
    renderFormAsCompleted: true,
    onSubmit: null,
    scrollContainerRef: scrollRef,
  });
  const flow = useKoraIntroFlow({
    actionId: action.id,
    form,
    onDone,
    onClose,
  });

  const blocked = formBlockedView(form);
  return (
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
        onClose={onClose}
        disabled={false}
        progressSaved={false}
        onWithdraw={null}
      />
      {blocked !== null ? (
        <TaskFlowPage>
          <TaskFlowTitle>{action.name}</TaskFlowTitle>
          {blocked}
        </TaskFlowPage>
      ) : flow.screen ? (
        <TaskFlowScreen
          key={flow.screenIndex}
          form={form}
          screen={flow.screen}
          nextReady={flow.nextReady}
          nextLabel={flow.nextLabel}
          nextIsLast={false}
          error={null}
          scrollRef={scrollRef}
          onBack={flow.back}
          onNext={() => void flow.next()}
        />
      ) : (
        <TaskFlowPage>
          <div className={cn(FLOW_COLUMN, "flex justify-center py-12")}>
            <Spinner />
          </div>
        </TaskFlowPage>
      )}
    </>
  );
}

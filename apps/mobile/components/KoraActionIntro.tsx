import type { FormSchema } from "@alliance/common/forms/form-schema";
import type { ActionDto } from "@alliance/shared/client";
import { flowMotion } from "@alliance/shared/forms/flowStyle";
import { taskFlow } from "@alliance/shared/lib/copy";
import { useKoraIntroFlow } from "@alliance/shared/lib/useKoraActionTask";
import { useTaskForm } from "@alliance/shared/lib/useTaskForm";
import { parseStoredFormSchema } from "@alliance/shared/parsed-dtos";
import { type ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "../lib/AuthContext";
import { colors } from "../lib/style/colors";
import { formBlockedView } from "./forms/FormElements";
import { useMobileFormState } from "./forms/useMobileFormState";
import ProgressBar from "./system/ProgressBar";
import Text from "./system/Text";
import { timingFor } from "./taskflow/flowMotion";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import TaskFlowScreen, {
  TaskFlowPage,
  TaskFlowTitle,
} from "./taskflow/TaskFlowScreen";

const PROGRESS_TIMING = timingFor(flowMotion.progress);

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
      <TaskFlowHeader
        onClose={props.onClose}
        disabled={false}
        progressSaved={false}
        onWithdraw={null}
      />
      <View className="flex-1 items-center justify-center p-5">{children}</View>
    </>
  );
  if (isPending) return page(<ActivityIndicator color={colors.green} />);
  return page(
    <Text className="text-center text-red-500">
      {error?.message ?? taskFlow.formLoadFailed}
    </Text>,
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
  const { user, isLoading: userLoading } = useAuth();
  const form = useMobileFormState({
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
      <View className="px-4 pt-2">
        <ProgressBar percentage={flow.progress} fillTiming={PROGRESS_TIMING} />
      </View>
      <TaskFlowHeader
        onClose={onClose}
        disabled={false}
        progressSaved={false}
        onWithdraw={null}
      />
      <View className="flex-1">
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
            onBack={flow.back}
            onNext={() => void flow.next()}
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={colors.green} />
          </View>
        )}
      </View>
    </>
  );
}

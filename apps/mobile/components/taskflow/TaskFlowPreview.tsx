import { type ActionDto } from "@alliance/shared/client";
import {
  DrawnCopyContext,
  type DrawnCopy,
} from "@alliance/shared/lib/drawnCopy";
import { useKoraBuiltInIntro } from "@alliance/shared/lib/useKoraBuiltInIntro";
import {
  useListedTask,
  usePreviewedFlow,
  useReportReady,
  useTaskFlowSource,
  type TaskFlowSource,
} from "@alliance/shared/lib/useTaskFlowSource";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ActivityIndicator, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../lib/AuthContext";
import { colors } from "../../lib/style/colors";
import { useKoraIntroSeen } from "../../lib/useKoraIntroSeen";
import KoraIntroFirstPage from "../KoraIntroFirstPage";
import { useMobileFormState } from "../forms/useMobileFormState";
import ProgressBar from "../system/ProgressBar";
import TaskFlowHeader from "./TaskFlowHeader";
import TaskFlowScreen from "./TaskFlowScreen";

const noop = () => {};

const blank = <View className="flex-1 bg-white" />;

/**
 * The screen the task `actionId` opens on, drawn by that task's own code and
 * laid out as its modal lays it out, so the modal opens over it without a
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
 * What a Kora review's modal shows while its page loads: the built-in
 * intro's first page until the app has shown that review, else a spinner,
 * as for a review whose intro is its task form's. Its review isn't loaded,
 * since loading one starts it.
 */
function KoraReviewPreview({
  actionId,
  onReady,
}: {
  actionId: number;
  onReady?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { seen } = useKoraIntroSeen({ actionId, userId: useAuth().user?.id });
  const builtIn = useKoraBuiltInIntro(actionId);
  useReportReady(
    seen === true || (seen === false && builtIn !== null),
    onReady,
  );
  return (
    <View
      className="flex-1 bg-white"
      style={{ paddingTop: insets.top }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {seen === false && builtIn === true ? (
        <KoraIntroFirstPage onClose={noop} />
      ) : (
        <>
          <TaskFlowHeader
            onClose={noop}
            disabled={false}
            progressSaved={false}
            onWithdraw={null}
          />
          <View className="flex-1 items-center justify-center p-5">
            <ActivityIndicator color={colors.green} />
          </View>
        </>
      )}
    </View>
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
  const { user, isAuthenticated, isLoading } = useAuth();
  const insets = useSafeAreaInsets();
  const form = useMobileFormState({
    form: schema,
    id: formId,
    formSnapshotId,
    actionId: action.id,
    persistKey: String(taskFormId),
    syncDraftToServer: isAuthenticated,
    userId: user?.id,
    user,
    userLoading: isLoading,
    loadCurrentUserLocation: !!user && isAuthenticated,
    onSubmit: null,
  });
  const flow = usePreviewedFlow({
    source,
    form,
    storage: AsyncStorage,
    onReady,
  });

  return (
    <View
      className="flex-1 bg-white"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View className="px-4" style={{ paddingTop: insets.top + 8 }}>
        <ProgressBar percentage={flow.progress} />
      </View>
      <TaskFlowHeader
        onClose={noop}
        disabled={false}
        progressSaved={false}
        onWithdraw={noop}
      />
      <View className="flex-1">
        {flow.screen ? (
          <TaskFlowScreen
            form={form}
            screen={flow.screen}
            nextReady={flow.nextReady}
            nextLabel={flow.nextLabel}
            nextIsLast={flow.nextIsLast}
            error={null}
            onBack={noop}
            onNext={noop}
          />
        ) : null}
      </View>
    </View>
  );
}

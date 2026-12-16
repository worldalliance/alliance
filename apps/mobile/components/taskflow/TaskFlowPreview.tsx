import { type ActionDto } from "@alliance/shared/client";
import { useFlowPosition } from "@alliance/shared/forms/useFlowPosition";
import { TaskFlowMode, useTaskFlow } from "@alliance/shared/forms/useTaskFlow";
import { useActionsQuery } from "@alliance/shared/lib/actionsListPage";
import { useAction } from "@alliance/shared/lib/useAction";
import { useKoraBuiltInIntro } from "@alliance/shared/lib/useKoraBuiltInIntro";
import {
  previewPosition,
  type TaskFlowSource,
  useReportReady,
  useTaskFlowSource,
} from "@alliance/shared/lib/useTaskFlowSource";
import { useTaskForm } from "@alliance/shared/lib/useTaskForm";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef } from "react";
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
 * jump. Nothing in it responds or saves. Blank until the task loads.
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
  const { seen } = useKoraIntroSeen(actionId);
  const builtIn = useKoraBuiltInIntro(actionId);
  const details = useAction(actionId);
  const form = useTaskForm(details.data?.taskFormId ?? null);
  // A failed load leaves the spinner, which is what the review shows then too.
  const failed = details.isError || form.isError;
  useReportReady(
    seen === true || (seen === false && (builtIn !== null || failed)),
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
    persistKey: null,
    userId: user?.id,
    user,
    userLoading: isLoading,
    loadCurrentUserLocation: !!user && isAuthenticated,
    acceptsCachedContext: true,
    onSubmit: null,
  });
  const position = useFlowPosition({
    taskFormId,
    formSnapshotId,
    storage: AsyncStorage,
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

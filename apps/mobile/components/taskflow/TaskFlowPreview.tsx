import { TaskPreview, taskPageName } from "@alliance/shared/lib/TaskPreview";
import { KeepDrawn, type DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { useKoraBuiltInIntro } from "@alliance/shared/lib/useKoraBuiltInIntro";
import {
  usePreviewedFlow,
  useReportReady,
  type TaskFlowSource,
} from "@alliance/shared/lib/useTaskFlowSource";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ActivityIndicator, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../lib/AuthContext";
import { colors } from "../../lib/style/colors";
import { useKoraIntroSeen } from "../../lib/useKoraIntroSeen";
import KoraIntroFirstPage from "../KoraIntroFirstPage";
import { formBlockedView } from "../forms/FormElements";
import { useMobileFormState } from "../forms/useMobileFormState";
import ProgressBar from "../system/ProgressBar";
import TaskFlowHeader from "./TaskFlowHeader";
import TaskFlowScreen, { TaskFlowPage, TaskFlowTitle } from "./TaskFlowScreen";

const noop = () => {};

const blank = <View className="flex-1 bg-white" />;

/**
 * The screen the task `actionId` opens on, drawn by that task's own code and
 * laid out as its modal lays it out, so the modal opens over it without a
 * jump. Nothing in it responds. Blank until the task loads.
 */
export default function TaskFlowPreview({
  copy,
  actionId,
  onReady,
}: {
  copy: DrawnCopy;
  actionId: number;
  /** Called once the first screen has drawn; never when it can't be. */
  onReady?: () => void;
}) {
  return (
    <TaskPreview
      copy={copy}
      actionId={actionId}
      blank={blank}
      renderForm={(source) => <FirstScreen source={source} onReady={onReady} />}
      renderKoraReview={() => (
        <KoraReviewPreview actionId={actionId} onReady={onReady} />
      )}
    />
  );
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
  const ready = seen === true || (seen === false && builtIn !== null);
  useReportReady(ready, onReady);
  const page = (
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
  return (
    <KeepDrawn name={taskPageName(actionId)} ready={ready}>
      {page}
    </KeepDrawn>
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
  const blocked = formBlockedView(form);

  const page = (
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
        progressSaved={blocked === null && flow.progressSaved}
        onWithdraw={
          blocked === null && !action.isContractSigningAction ? noop : null
        }
      />
      <View className="flex-1">
        {blocked ? (
          <TaskFlowPage>
            <TaskFlowTitle>{action.name}</TaskFlowTitle>
            {blocked}
          </TaskFlowPage>
        ) : flow.screen ? (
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
  return (
    <KeepDrawn name={taskPageName(action.id)} ready={flow.open}>
      {page}
    </KeepDrawn>
  );
}

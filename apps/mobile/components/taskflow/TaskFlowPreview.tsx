import { TaskPreview, taskPageName } from "@alliance/shared/lib/TaskPreview";
import {
  KeepDrawn,
  useHoldsDrawnCopy,
  type DrawnCopy,
} from "@alliance/shared/lib/drawnCopy";
import { useKoraBuiltInIntro } from "@alliance/shared/lib/useKoraBuiltInIntro";
import {
  usePreviewedFlow,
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
 * What a Kora review's modal shows while its page loads: the built-in
 * intro's first page until the app has shown that review, else a spinner,
 * as for a review whose intro is its task form's. Its review isn't loaded,
 * since loading one starts it.
 */
function KoraReviewPreview({ actionId }: { actionId: number }) {
  const insets = useSafeAreaInsets();
  const { seen } = useKoraIntroSeen({ actionId, userId: useAuth().user?.id });
  const builtIn = useKoraBuiltInIntro(actionId);
  const ready = seen === true || (seen === false && builtIn !== null);
  useHoldsDrawnCopy(!ready);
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

function FirstScreen({ source }: { source: TaskFlowSource }) {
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
  const { flow, drawn } = usePreviewedFlow({
    source,
    form,
    storage: AsyncStorage,
  });
  // A field that fills itself in as it mounts would keep the draft from being restored.
  const blocked = flow.open ? formBlockedView(form) : null;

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
        ) : flow.open && flow.screen ? (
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
    <KeepDrawn name={taskPageName(action.id)} ready={drawn}>
      {page}
    </KeepDrawn>
  );
}

import { type FormSchema } from "@alliance/common/forms/form-schema";
import {
  type ActionDto,
  type FormResponseDto,
  type SubmitFormDto,
} from "@alliance/shared/client";
import { FlowButtonKind, flowMotion } from "@alliance/shared/forms/flowStyle";
import {
  completionSubmission,
  usePostedSubmission,
} from "@alliance/shared/forms/postedOutput";
import { useFlowPosition } from "@alliance/shared/forms/useFlowPosition";
import { useOutputSharing } from "@alliance/shared/forms/useOutputSharing";
import {
  flowInputsSettled,
  FlowStage,
  TASK_FLOW_MODE_RULES,
  type TaskFlowMode,
  useTaskFlow,
} from "@alliance/shared/forms/useTaskFlow";
import { type WithdrawFromAction } from "@alliance/shared/lib/actionTaskPanel";
import { useHoldsDrawnCopy } from "@alliance/shared/lib/drawnCopy";
import {
  useReopenLeftTask,
  useTaskFlowReturn,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { offerNext, useNextTask } from "@alliance/shared/lib/useNextTask";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  useWindowDimensions,
  View,
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../lib/AuthContext";
import { colors } from "../../lib/style/colors";
import { useTaskFlowExits } from "../../lib/useTaskFlowExits";
import { formBlockedView } from "../forms/FormElements";
import { useMobileFormState } from "../forms/useMobileFormState";
import WithdrawalModal from "../forms/WithdrawalModal";
import ProgressBar from "../system/ProgressBar";
import { CardWithdrawContext } from "./CardWithdrawContext";
import FlowButton from "./FlowButton";
import { animateTo, timingFor } from "./flowMotion";
import TaskAnswersCard from "./TaskAnswersCard";
import TaskFlowComplete from "./TaskFlowComplete";
import TaskFlowHeader, { TaskFlowWithdrawButton } from "./TaskFlowHeader";
import TaskFlowScreen, { TaskFlowPage, TaskFlowTitle } from "./TaskFlowScreen";
import TaskOutline from "./TaskOutline";

const PROGRESS_TIMING = timingFor(flowMotion.progress);

type TaskFlowProps = {
  action: ActionDto;
  mode: TaskFlowMode;
  /** The submission a read-only flow shows. */
  completedFormResponse?: FormResponseDto;
  schema: FormSchema;
  formId: number;
  taskFormId: number;
  formSnapshotId: number;
  /** The saved response, or null when the submit failed. */
  submitTaskForm: (data: SubmitFormDto) => Promise<FormResponseDto | null>;
  submitError: string | null;
  reloadSourceHistories: number;
  onCompleteAction: () => void;
  onFormStarted: () => void;
  onAbandonAction?: WithdrawFromAction;
};

/**
 * `onCompleteAction` runs only once the member leaves the completion screen
 * of a live flow, since completing the action unmounts this panel.
 */
export default function TaskFlow({
  action,
  mode,
  completedFormResponse,
  schema,
  formId,
  taskFormId,
  formSnapshotId,
  onCompleteAction,
  onFormStarted,
  onAbandonAction,
  submitTaskForm,
  submitError: error,
  reloadSourceHistories,
}: TaskFlowProps) {
  const { user, isAuthenticated, isLoading: userLoading } = useAuth();
  const { records, readOnly, withdraws } = TASK_FLOW_MODE_RULES[mode];
  const withdraw = withdraws ? onAbandonAction : undefined;
  const [savedResponse, setSavedResponse] = useState<FormResponseDto | null>(
    null,
  );
  const submittedResponse = savedResponse ?? completedFormResponse ?? null;
  const sharing = useOutputSharing({ schema, response: submittedResponse });
  const submit = async (data: SubmitFormDto) => {
    const saved = await submitTaskForm(data);
    if (saved) setSavedResponse(saved);
    return saved !== null;
  };
  const form = useMobileFormState({
    form: schema,
    id: formId,
    formSnapshotId,
    actionId: action.id,
    persistKey: records ? String(taskFormId) : null,
    reloadSourceHistories,
    userId: user?.id,
    user,
    userLoading,
    loadCurrentUserLocation: !!user && isAuthenticated,
    syncDraftToServer: records && isAuthenticated,
    renderFormAsCompleted: readOnly,
    completedFormResponse,
    onFormStarted,
    onAbandonAction: withdraw,
    onSubmit: records ? submit : null,
  });
  const completedSubmission = usePostedSubmission(
    completedFormResponse,
    form.randomizationKey,
  );
  const insets = useSafeAreaInsets();
  const position = useFlowPosition({
    taskFormId,
    formSnapshotId,
    storage: AsyncStorage,
  });
  const flow = useTaskFlow({
    actionId: action.id,
    mode,
    form,
    position,
    onExit: () => void dismiss(),
  });
  useHoldsDrawnCopy(flow.outline === null);
  const isFocused = useIsFocused();
  const { id: pageActionId } = useLocalSearchParams<{ id?: string }>();
  const onTaskPage = pageActionId === String(action.id);
  const { leaveTask } = useTaskFlowReturn();
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const placeWithdraw = useContext(CardWithdrawContext);
  const openWithdraw = useCallback(() => setWithdrawOpen(true), []);
  // Only while the flow is closed, so one withdraw control shows at a time.
  const cardCanWithdraw =
    withdraw !== undefined && flow.stage === FlowStage.Closed;
  useEffect(() => {
    if (!placeWithdraw) return;
    placeWithdraw(cardCanWithdraw ? openWithdraw : null);
    return () => placeWithdraw(null);
  }, [placeWithdraw, cardCanWithdraw, openWithdraw]);

  const opensInPlace = useReopenLeftTask({
    actionId: action.id,
    onTaskPage: isFocused && onTaskPage,
    ready: position.loaded && form.visibilitySettled,
    continueReady: flowInputsSettled(form),
    begin: flow.begin,
    onContinued: () => onContinued(),
  });

  const { height } = useWindowDimensions();
  const offset = useSharedValue(1);
  const opacity = useSharedValue(1);
  const panelOpacity = useSharedValue(1);
  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value * height }],
    opacity: panelOpacity.value,
  }));
  const completeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const shown = flow.stage !== FlowStage.Closed;
  const entered = useRef(false);
  useEffect(() => {
    if (shown) return;
    setWithdrawOpen(false);
    entered.current = false;
    offset.value = 1;
    opacity.value = 1;
    panelOpacity.value = 1;
  }, [shown, offset, opacity, panelOpacity]);
  // Starts on the panel's first layout: the modal shows its content a few
  // frames after opening, which would hide the curve's fastest frames.
  const enter = () => {
    if (entered.current) return;
    entered.current = true;
    if (opensInPlace.current) {
      // Fades in over the cover the previous task's panel left behind.
      opensInPlace.current = false;
      offset.value = 0;
      panelOpacity.value = 0;
      void animateTo({
        value: panelOpacity,
        to: 1,
        motion: flowMotion.recolor,
      });
      return;
    }
    void animateTo({ value: offset, to: 0, motion: flowMotion.expand });
  };

  const closing = useRef(false);
  // A submit that lands mid-close would complete the task behind a closed flow.
  const close = async (then: () => void) => {
    if (closing.current || form.submitting) return;
    closing.current = true;
    if (flow.stage === FlowStage.Complete) {
      await animateTo({ value: opacity, to: 0, motion: flowMotion.recolor });
    }
    await animateTo({ value: offset, to: 1, motion: flowMotion.collapse });
    closing.current = false;
    flow.close();
    then();
  };
  const {
    dismiss,
    finish,
    openTask,
    goHome,
    onContinued,
    takeContinued,
    onWithdrawal,
  } = useTaskFlowExits({
    complete: flow.stage === FlowStage.Complete,
    onComplete: records ? onCompleteAction : null,
    close,
    closeNow: flow.close,
    isClosing: () => closing.current,
  });
  const next = useNextTask({
    finishedActionId: action.id,
    loads: flow.stage !== FlowStage.Closed && isAuthenticated && records,
    complete: flow.stage === FlowStage.Complete,
  });

  // A submit in flight lands on the completion screen, so leaving waits for it.
  const { stage, close: closeFlow } = flow;
  useEffect(() => {
    if (isFocused || stage === FlowStage.Closed) return;
    if (form.submitting || closing.current) return;
    closeFlow();
    if (stage !== FlowStage.Complete) {
      const continued = takeContinued();
      if (onTaskPage) leaveTask({ actionId: action.id, continued });
    } else if (records) onCompleteAction();
  }, [
    isFocused,
    stage,
    form.submitting,
    closeFlow,
    records,
    onCompleteAction,
    onTaskPage,
    action.id,
    leaveTask,
    takeContinued,
  ]);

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
            error={error}
            onBack={flow.back}
            onNext={() => void flow.next()}
          />
        );
      case FlowStage.Complete:
        return (
          <Animated.View className="flex-1" style={completeStyle}>
            <TaskFlowComplete
              schema={form.schema}
              submission={completionSubmission({
                saved: submittedResponse,
                form,
                unsaved: records
                  ? null
                  : { formId, answers: flow.submittedAnswers ?? {} },
              })}
              sharing={isAuthenticated ? sharing : null}
              user={user}
              onClose={() => void dismiss()}
              actionId={action.id}
              onGoHome={goHome}
              onOpenTaskPage={() =>
                void finish(
                  onTaskPage
                    ? undefined
                    : () => router.push(`/actions/${action.id}`),
                )
              }
              onInvite={() => router.push("/invites")}
              next={offerNext(next, openTask)}
            />
          </Animated.View>
        );
      default:
        throw new Error(`unknown flow stage: ${flow.stage satisfies never}`);
    }
  };

  const withdrawalModal = (visible: boolean) =>
    withdraw ? (
      <WithdrawalModal
        visible={visible}
        onClose={() => setWithdrawOpen(false)}
        disabled={form.submitting}
        onWithdraw={(withdrawal) => {
          setWithdrawOpen(false);
          if (form.submitting) return;
          void form.handleAbandon(withdrawal).then((withdrawn) => {
            if (withdrawn) position.clear();
            onWithdrawal(withdrawn);
          });
        }}
      />
    ) : null;

  return (
    <View>
      {flow.outline === null ? (
        <View className="items-center">
          <ActivityIndicator color={colors.green} />
        </View>
      ) : (
        <>
          {flow.outline.length > 1 ? (
            <TaskOutline steps={flow.outline} className="mb-6" />
          ) : null}
          <View className="flex-row items-center gap-x-3">
            <FlowButton
              kind={
                readOnly ? FlowButtonKind.Secondary : FlowButtonKind.Primary
              }
              onPress={flow.begin}
              loading={!position.loaded || form.submitting}
              title={flow.beginLabel}
              iconRight={ArrowRight}
              className="flex-1"
            />
            {withdraw && !placeWithdraw ? (
              <TaskFlowWithdrawButton onPress={openWithdraw} />
            ) : null}
          </View>
        </>
      )}
      {completedFormResponse ? (
        <TaskAnswersCard
          className="mt-4 border border-zinc-200"
          submission={completedSubmission}
          user={user}
          completedAt={completedFormResponse.createdAt}
        />
      ) : null}
      {withdrawalModal(withdrawOpen && !shown)}
      <Modal
        visible={shown}
        transparent
        animationType="none"
        onRequestClose={() => void dismiss()}
      >
        {/* A modal is outside the app's gesture root on Android. */}
        <GestureHandlerRootView className="flex-1">
          <Animated.View
            className="flex-1 bg-white"
            style={panelStyle}
            onLayout={enter}
          >
            {flow.open ? (
              <>
                <View className="px-4" style={{ paddingTop: insets.top + 8 }}>
                  <ProgressBar
                    percentage={flow.progress}
                    fillTiming={PROGRESS_TIMING}
                  />
                </View>
                <TaskFlowHeader
                  onClose={() => void dismiss()}
                  disabled={form.submitting}
                  progressSaved={
                    blocked === null && !form.saveFailed && flow.progressSaved
                  }
                  onWithdraw={
                    withdraw && blocked === null ? openWithdraw : null
                  }
                />
              </>
            ) : null}
            <View className="flex-1">{renderStage()}</View>
          </Animated.View>
        </GestureHandlerRootView>
        {withdrawalModal(withdrawOpen && shown)}
      </Modal>
    </View>
  );
}

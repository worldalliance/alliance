import type { ActionDto } from "@alliance/shared/client";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { koraActionBeginLabel } from "@alliance/shared/lib/useKoraActionStarted";
import {
  KoraTaskStep,
  useKoraActionTask,
} from "@alliance/shared/lib/useKoraActionTask";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react-native";
import { Modal, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import KoraActionIntro from "./KoraActionIntro";
import { KoraReviewScreen } from "./KoraReviewScreen";
import Text from "./system/Text";
import FlowButton from "./taskflow/FlowButton";
import TaskFlowHeader from "./taskflow/TaskFlowHeader";
import { TaskFlowPage, TaskFlowTitle } from "./taskflow/TaskFlowScreen";

/** The task panel of a Kora review action: its task form's pages, if it has one, then the review, sliding up over the app as a task form does. */
export default function KoraActionTask({
  action,
  onReturn,
}: {
  action: ActionDto;
  /** Refetches the action, which the reviews may have completed. */
  onReturn: () => void;
}) {
  const task = useKoraActionTask(action);
  const { step, setStep, taskFormId, preview, completed, started } = task;
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const close = () => {
    setStep(null);
    void queryClient.invalidateQueries({
      queryKey: queryKeys.koraActionProgress(action.id),
    });
    onReturn();
  };

  const renderStep = () => {
    switch (step) {
      case null:
        return null;
      case KoraTaskStep.Intro:
        return taskFormId === null ? null : (
          <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
            <KoraActionIntro
              action={action}
              taskFormId={taskFormId}
              onDone={() => setStep(KoraTaskStep.Review)}
              onClose={close}
            />
          </View>
        );
      case KoraTaskStep.Review:
        return preview ? (
          <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
            <TaskFlowHeader
              onClose={close}
              disabled={false}
              progressSaved={false}
              onWithdraw={null}
            />
            <TaskFlowPage>
              <TaskFlowTitle>{KORA_ACTION_COPY.previewTitle}</TaskFlowTitle>
              <Text>{KORA_ACTION_COPY.previewNote}</Text>
            </TaskFlowPage>
          </View>
        ) : (
          <KoraReviewScreen
            actionId={completed ? null : action.id}
            onClose={close}
          />
        );
      default:
        throw new Error(`unknown Kora task step: ${step satisfies never}`);
    }
  };

  return (
    <View>
      {completed ? (
        <View className="gap-y-4">
          <Text>{KORA_ACTION_COPY.continueNote}</Text>
          <FlowButton
            kind={FlowButtonKind.Secondary}
            title={KORA_ACTION_COPY.reviewMore}
            iconRight={ArrowRight}
            onPress={() => setStep(KoraTaskStep.Review)}
          />
        </View>
      ) : task.begins ? (
        <View className="gap-y-3">
          <FlowButton
            kind={FlowButtonKind.Primary}
            title={koraActionBeginLabel(started)}
            loading={task.startLoading}
            iconRight={ArrowRight}
            onPress={() => setStep(task.firstStep)}
          />
          {task.offersIntro ? (
            <FlowButton
              kind={FlowButtonKind.Secondary}
              title={KORA_ACTION_COPY.viewIntro}
              onPress={() => setStep(KoraTaskStep.Intro)}
            />
          ) : null}
        </View>
      ) : null}
      <Modal
        visible={step !== null}
        animationType="slide"
        onRequestClose={close}
      >
        {renderStep()}
      </Modal>
    </View>
  );
}

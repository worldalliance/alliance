import type { ActionDto } from "@alliance/shared/client";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { useInvalidateActions } from "@alliance/shared/lib/actionsListPage";
import { canCompleteAction } from "@alliance/shared/lib/actionUtils";
import { taskFlow } from "@alliance/shared/lib/copy";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { useMarkTaskCompleting } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { useKoraActionLabel } from "@alliance/shared/lib/useKoraActionLabel";
import { useKoraActionWithdraw } from "@alliance/shared/lib/useKoraActionWithdraw";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react-native";
import { useCallback, useContext, useEffect, useState } from "react";
import { Modal, View } from "react-native";
import WithdrawalModal from "./forms/WithdrawalModal";
import KoraActionOutput from "./KoraActionOutput";
import { KoraReviewScreen } from "./KoraReviewScreen";
import Text from "./system/Text";
import { CardWithdrawContext } from "./taskflow/CardWithdrawContext";
import FlowButton from "./taskflow/FlowButton";
import { TaskFlowWithdrawButton } from "./taskflow/TaskFlowHeader";

/** The task panel of a Kora review action: the review slides up over the app as a task form does. */
export default function KoraActionTask({
  action,
  onWithdrawn,
}: {
  action: ActionDto;
  /** Refetches the action once the member has withdrawn from it here, before opening the review. */
  onWithdrawn: () => void;
}) {
  const [open, setOpen] = useState(false);
  // The server completes the action once the last conversation is saved, with
  // the exit survey still open.
  useMarkTaskCompleting({ actionId: action.id, completing: open });
  const queryClient = useQueryClient();
  const invalidateActions = useInvalidateActions();
  const close = () => {
    setOpen(false);
    void queryClient.invalidateQueries({
      queryKey: queryKeys.koraActionProgress(action.id),
    });
    // The reviews may have completed the action or the member withdrawn from it.
    invalidateActions();
  };
  const completed = action.viewer?.relation === "completed";
  const canBegin = !completed && canCompleteAction(action);
  const label = useKoraActionLabel({ actionId: action.id, enabled: canBegin });
  const withdrawal = useKoraActionWithdraw({
    actionId: action.id,
    onWithdrawn,
  });
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const openWithdraw = useCallback(() => setWithdrawOpen(true), []);
  const placeWithdraw = useContext(CardWithdrawContext);
  useEffect(() => {
    if (!placeWithdraw) return;
    placeWithdraw(canBegin ? openWithdraw : null);
    return () => placeWithdraw(null);
  }, [placeWithdraw, canBegin, openWithdraw]);
  return (
    <View>
      {completed ? (
        <View className="gap-y-4">
          <KoraActionOutput actionId={action.id} />
          <Text>{KORA_ACTION_COPY.continueNote}</Text>
          <FlowButton
            kind={FlowButtonKind.Secondary}
            title={KORA_ACTION_COPY.reviewMore}
            iconRight={ArrowRight}
            onPress={() => setOpen(true)}
          />
        </View>
      ) : canBegin ? (
        <View className="flex-row items-center gap-x-3">
          <FlowButton
            kind={FlowButtonKind.Primary}
            title={label ?? taskFlow.begin}
            loading={label === null}
            iconRight={ArrowRight}
            onPress={() => setOpen(true)}
            className="flex-1"
          />
          {placeWithdraw ? null : (
            <TaskFlowWithdrawButton onPress={openWithdraw} />
          )}
        </View>
      ) : null}
      {withdrawal.error ? (
        <Text className="mt-2 text-red-500">{withdrawal.error}</Text>
      ) : null}
      <WithdrawalModal
        visible={withdrawOpen}
        onClose={() => setWithdrawOpen(false)}
        disabled={withdrawal.pending}
        onWithdraw={(choice) => {
          setWithdrawOpen(false);
          void withdrawal.withdraw(choice);
        }}
      />
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <KoraReviewScreen
          actionId={completed ? null : action.id}
          onClose={close}
        />
      </Modal>
    </View>
  );
}

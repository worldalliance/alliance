import { GENERIC_FAILURE } from "@alliance/common/errorMessage";
import {
  koraActionMorePath,
  koraActionReviewPath,
  koraReviewOpensNextTask,
} from "@alliance/common/kora";
import type { ActionDto } from "@alliance/shared/client";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { canCompleteAction } from "@alliance/shared/lib/actionUtils";
import { taskFlow } from "@alliance/shared/lib/copy";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { useMarkTaskCompleting } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { useKoraActionLabel } from "@alliance/shared/lib/useKoraActionLabel";
import { useKoraActionWithdraw } from "@alliance/shared/lib/useKoraActionWithdraw";
import { useKoraReviewMore } from "@alliance/shared/lib/useKoraReviewMore";
import { useNextTask } from "@alliance/shared/lib/useNextTask";
import { ArrowRight } from "lucide-react-native";
import { useCallback, useContext, useEffect, useState } from "react";
import { View } from "react-native";
import { useKoraReviewPanel } from "../lib/useKoraReviewPanel";
import WithdrawalModal from "./forms/WithdrawalModal";
import KoraActionOutput from "./KoraActionOutput";
import { KoraReviewModal } from "./KoraReviewScreen";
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
  const actionPath = koraActionReviewPath(action.id);
  const completed = action.viewer?.relation === "completed";
  const canBegin = !completed && canCompleteAction(action);
  const label = useKoraActionLabel({ actionId: action.id, enabled: canBegin });
  const { open, setOpen, inPlace, close, openTask, goHome } =
    useKoraReviewPanel({
      actionId: action.id,
      ready: canBegin && label !== null,
    });
  // The server completes the action once the last conversation is saved, with
  // the exit survey still open.
  useMarkTaskCompleting({
    actionId: action.id,
    completing: open === actionPath,
  });
  // The page offers the next task by the same pick; loading it here too readies
  // the app's own copy of that task's first page, which shows after the swipe.
  useNextTask({
    finishedActionId: action.id,
    loads: open !== null,
    complete: false,
  });
  const more = useKoraReviewMore({
    actionId: action.id,
    enabled: completed,
    onStarted: () => setOpen(koraActionMorePath(action.id)),
  });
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
          {more.available ? (
            <FlowButton
              kind={FlowButtonKind.Primary}
              title={KORA_ACTION_COPY.reviewMore}
              loading={more.pending}
              iconRight={ArrowRight}
              onPress={more.start}
            />
          ) : null}
          {more.failed ? (
            <Text className="text-red-500">{GENERIC_FAILURE}</Text>
          ) : null}
        </View>
      ) : canBegin ? (
        <View className="flex-row items-center gap-x-3">
          <FlowButton
            kind={FlowButtonKind.Primary}
            title={label ?? taskFlow.begin}
            loading={label === null}
            iconRight={ArrowRight}
            onPress={() => setOpen(actionPath)}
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
      <KoraReviewModal
        open={open !== null}
        path={koraReviewOpensNextTask(open ?? actionPath)}
        actionId={open === actionPath ? action.id : null}
        opensInPlace={inPlace}
        onClose={close}
        onOpenTask={openTask}
        onGoHome={goHome}
      />
    </View>
  );
}

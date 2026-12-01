import type { ActionDto } from "@alliance/shared/client";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import { canCompleteAction } from "@alliance/shared/lib/actionUtils";
import { taskFlow } from "@alliance/shared/lib/copy";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { useMarkTaskCompleting } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { useKoraActionLabel } from "@alliance/shared/lib/useKoraActionLabel";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react-native";
import { useState } from "react";
import { Modal, View } from "react-native";
import { KoraReviewScreen } from "./KoraReviewScreen";
import Text from "./system/Text";
import FlowButton from "./taskflow/FlowButton";

/** The task panel of a Kora review action: the review slides up over the app as a task form does. */
export default function KoraActionTask({
  action,
  onReturn,
}: {
  action: ActionDto;
  /** Refetches the action, which the reviews may have completed. */
  onReturn: () => void;
}) {
  const [open, setOpen] = useState(false);
  // The server completes the action once the last conversation is saved, with
  // the exit survey still open.
  useMarkTaskCompleting({ actionId: action.id, completing: open });
  const queryClient = useQueryClient();
  const close = () => {
    setOpen(false);
    void queryClient.invalidateQueries({
      queryKey: queryKeys.koraActionProgress(action.id),
    });
    onReturn();
  };
  const completed = action.viewer?.relation === "completed";
  const canBegin = !completed && canCompleteAction(action);
  const label = useKoraActionLabel({ actionId: action.id, enabled: canBegin });
  return (
    <View>
      {completed ? (
        <View className="gap-y-4">
          <Text>{KORA_ACTION_COPY.continueNote}</Text>
          <FlowButton
            kind={FlowButtonKind.Secondary}
            title={KORA_ACTION_COPY.reviewMore}
            iconRight={ArrowRight}
            onPress={() => setOpen(true)}
          />
        </View>
      ) : canBegin ? (
        <FlowButton
          kind={FlowButtonKind.Primary}
          title={label ?? taskFlow.begin}
          loading={label === null}
          iconRight={ArrowRight}
          onPress={() => setOpen(true)}
        />
      ) : null}
      <Modal visible={open} animationType="slide" onRequestClose={close}>
        <KoraReviewScreen
          actionId={completed ? null : action.id}
          onClose={close}
        />
      </Modal>
    </View>
  );
}

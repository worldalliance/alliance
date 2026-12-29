import { flowMotion } from "@alliance/shared/forms/flowStyle";
import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import {
  useContinueCover,
  useHeldContinuation,
  useHeldHome,
  useHomeCover,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { usePathname } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { colors } from "../../lib/style/colors";
import TaskFlowPreview from "./TaskFlowPreview";
import TasksHomePreview from "./TasksHomePreview";

// The modal shows its content a few frames after opening, then fades in over `recolor`.
const HOLD_MS = flowMotion.recolor.durationMs * 2;

/**
 * Stands in for the flow's modal while the member moves from a completed task
 * into the next one, until that task's flow opens over it, or to their tasks
 * page, until it shows. It shows the page as the completion screen's card
 * left it at the top.
 */
export default function TaskFlowContinueCover() {
  const { actionId, leaving } = useHeldContinuation(HOLD_MS);
  const home = useHeldHome(HOLD_MS);
  if (actionId !== null) {
    return <Cover key={actionId} actionId={actionId} leaving={leaving} />;
  }
  return home.shown ? <HomeCover /> : null;
}

function HomeCover() {
  useHomeCover(usePathname() === "/");
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      {/* The flow recorded its completion as it handed over to this cover. */}
      <TasksHomePreview copy={DrawnCopy.Repeat} completedActionId={null} />
    </View>
  );
}

function Cover({ actionId, leaving }: { actionId: number; leaving: boolean }) {
  const pathname = usePathname();
  const slow = useContinueCover({
    pathname,
    onTaskPage: pathname === `/actions/${actionId}`,
  });
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <TaskFlowPreview copy={DrawnCopy.Repeat} actionId={actionId} />
      {slow && !leaving ? (
        <View
          style={StyleSheet.absoluteFill}
          className="items-center justify-center"
        >
          <ActivityIndicator size="large" color={colors.green} />
        </View>
      ) : null}
    </View>
  );
}

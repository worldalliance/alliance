import { TaskFlowCompletionProvider } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { ShownCompletedContext } from "@alliance/shared/lib/actionsListPage";
import {
  DrawnCopyContext,
  type DrawnCopy,
} from "@alliance/shared/lib/drawnCopy";
import { useReportReady } from "@alliance/shared/lib/useTaskFlowSource";
import { useTasksHomeLoaded } from "@alliance/shared/lib/useTasksHomeLoaded";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import HomeScreen from "../../app/(app)/index";
import { WithoutWalkthrough } from "../../lib/onboarding/walkthrough";
import { colors } from "../../lib/style/colors";
import TabBar from "../TabBar";

/** Within the copy's contexts, so it reads what the copy shows. */
function ReportLoaded({ onReady }: { onReady?: () => void }) {
  useReportReady(useTasksHomeLoaded(), onReady);
  return null;
}

/**
 * The member's tasks page with its tab bar, drawn by that page's own code and
 * laid out as the app lays it out, for the move there from a completion
 * screen, with `completedActionId`, that screen's task, as it will be once
 * the screen closes. It has its own completion provider, so it reads the
 * live task list the flow above holds for the real page. Nothing in it
 * responds.
 */
export default function TasksHomePreview({
  copy,
  completedActionId,
  onReady,
}: {
  copy: DrawnCopy;
  completedActionId: number | null;
  /** Called once everything the page opens with has loaded, or failed to. */
  onReady?: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <DrawnCopyContext.Provider value={copy}>
        <TaskFlowCompletionProvider>
          <ShownCompletedContext.Provider value={completedActionId}>
            <ReportLoaded onReady={onReady} />
            <WithoutWalkthrough>
              <View
                className="flex-1"
                style={{
                  paddingTop: insets.top,
                  backgroundColor: colors.grey[0],
                }}
              >
                <HomeScreen />
              </View>
              <TabBar />
            </WithoutWalkthrough>
          </ShownCompletedContext.Provider>
        </TaskFlowCompletionProvider>
      </DrawnCopyContext.Provider>
    </View>
  );
}

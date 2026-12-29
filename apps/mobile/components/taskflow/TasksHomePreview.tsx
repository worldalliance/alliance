import { TaskFlowCompletionProvider } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { ShownCompletedContext } from "@alliance/shared/lib/actionsListPage";
import { DrawnPage, type DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import HomeScreen from "../../app/(app)/index";
import { WithoutWalkthrough } from "../../lib/onboarding/walkthrough";
import { colors } from "../../lib/style/colors";
import TabBar from "../TabBar";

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
  onDrawn,
}: {
  copy: DrawnCopy;
  completedActionId: number | null;
  /** Hears whether everything the page opens with has loaded, or failed to. */
  onDrawn?: (drawn: boolean) => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <DrawnPage copy={copy} onDrawn={onDrawn}>
        <TaskFlowCompletionProvider>
          <ShownCompletedContext.Provider value={completedActionId}>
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
              <TabBar pathname="/" />
            </WithoutWalkthrough>
          </ShownCompletedContext.Provider>
        </TaskFlowCompletionProvider>
      </DrawnPage>
    </View>
  );
}

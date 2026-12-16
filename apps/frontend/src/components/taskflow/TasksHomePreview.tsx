import { TaskFlowCompletionProvider } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { ShownCompletedContext } from "@alliance/shared/lib/actionsListPage";
import {
  DrawnCopyContext,
  type DrawnCopy,
} from "@alliance/shared/lib/drawnCopy";
import { HomePageContent } from "../../pages/app/HomePage";

/**
 * The member's tasks page, drawn by that page's own code where the flow
 * panel sits, for the move there from a completion screen, with
 * `completedActionId`, that screen's task, as it will be once the screen
 * closes. It has its own completion provider, so it reads the live task list
 * the flow above holds for the real page. Where the panel covers the app's
 * top bar, it leaves the bar's strip clear for the real one beneath to show
 * through. Nothing in it responds or is announced.
 */
export default function TasksHomePreview({
  copy,
  completedActionId,
  onReady,
}: {
  copy: DrawnCopy;
  completedActionId: number | null;
  /** Called once the page shows its tasks, or that they couldn't load. */
  onReady?: () => void;
}) {
  return (
    <DrawnCopyContext.Provider value={copy}>
      <TaskFlowCompletionProvider>
        <ShownCompletedContext.Provider value={completedActionId}>
          <div
            aria-hidden
            inert
            // The page drops its scrollbar gutter while a flow panel is open; this
            // keeps the one the tasks page will have.
            className="h-full overflow-hidden pt-[var(--navbar-top-bar-height)] md:pt-0 lg:in-data-flow-panel:[scrollbar-gutter:stable]"
          >
            <div className="relative isolate flex h-full flex-col overflow-hidden bg-white">
              <HomePageContent onReady={onReady} />
            </div>
          </div>
        </ShownCompletedContext.Provider>
      </TaskFlowCompletionProvider>
    </DrawnCopyContext.Provider>
  );
}

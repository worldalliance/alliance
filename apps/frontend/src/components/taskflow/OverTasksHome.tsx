import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { type ReactNode } from "react";
import TasksHomePreview from "./TasksHomePreview";

/** For the screen swept away, so its edge reads against the page beneath. */
export const SWEPT_SHADOW = "shadow-[0_8px_24px_rgba(0,0,0,0.12)]";

/**
 * A completion screen, `over` the member's tasks page once it leads there, for
 * its end card to uncover as it carries the screen away. One element either
 * way, so the screen stays mounted as its card arrives.
 */
export default function OverTasksHome({
  over,
  completedActionId,
  onDrawn,
  children,
}: {
  over: boolean;
  completedActionId: number;
  onDrawn: (drawn: boolean) => void;
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      {over ? (
        <div className="absolute inset-0">
          <TasksHomePreview
            copy={DrawnCopy.First}
            completedActionId={completedActionId}
            onDrawn={onDrawn}
          />
        </div>
      ) : null}
      {children}
    </div>
  );
}

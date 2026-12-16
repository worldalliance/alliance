import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { type ReactNode } from "react";
import TasksHomePreview from "./TasksHomePreview";

/** For the screen swept away, so its edge reads against the page beneath. */
export const SWEPT_SHADOW = "shadow-[0_8px_24px_rgba(0,0,0,0.12)]";

/** A completion screen over the member's tasks page, which the screen uncovers as its end card carries it away. */
export default function OverTasksHome({
  completedActionId,
  onReady,
  children,
}: {
  completedActionId: number;
  onReady: () => void;
  children: ReactNode;
}) {
  return (
    <div className="relative flex min-h-0 flex-1 flex-col" data-reveals-below>
      <div className="absolute inset-0">
        <TasksHomePreview
          copy={DrawnCopy.First}
          completedActionId={completedActionId}
          onReady={onReady}
        />
      </div>
      {children}
    </div>
  );
}

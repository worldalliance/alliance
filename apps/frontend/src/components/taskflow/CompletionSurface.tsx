import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import {
  SWIPE_HINT_KEY,
  useIntroHint,
} from "@alliance/shared/lib/useIntroHint";
import {
  leadsHome,
  type NoNextTask,
  type OfferedTask,
} from "@alliance/shared/lib/useNextTask";
import { cn } from "@alliance/shared/styles/util";
import { useMediaQuery } from "@alliance/sharedweb/lib/useMediaQuery";
import { type ComponentProps, type ReactNode, useRef, useState } from "react";
import { REDUCED_MOTION } from "./flowMotion";
import { localFlowStorage } from "./localFlowStorage";
import NextTaskCard, { SURFACE_FADE } from "./NextTaskCard";
import TasksHomePreview from "./TasksHomePreview";

// Tailwind's `md`, where the side nav shows beside the flow.
const WIDE_QUERY = "(min-width: 48rem)";

/**
 * A completion screen, `children`, with the card at its foot that `next` asks
 * for. The card brings the next task up over it, or, with no task left,
 * carries it away over the member's tasks page, drawn beneath. One tree
 * whichever it is, so the screen stays mounted as its card arrives or changes.
 */
export default function CompletionSurface({
  next,
  actionId,
  fading = false,
  onGoHome,
  children,
  ...props
}: {
  next: OfferedTask | NoNextTask;
  /** The task this screen completes. */
  actionId: number;
  fading?: boolean;
  /** Takes the member to their tasks page from the card shown when none are left. */
  onGoHome: () => void;
  children: ReactNode;
} & Pick<ComponentProps<"div">, "onPointerDown" | "onClick">) {
  const surface = useRef<HTMLDivElement>(null);
  const swipes = !useMediaQuery(WIDE_QUERY);
  // Whether the page the card leads to has drawn. Each page takes back its own report as it goes.
  const [drawn, setDrawn] = useState(false);
  // Here rather than in the card, so a card that replaces another keeps it.
  const hint = useIntroHint({
    key: SWIPE_HINT_KEY,
    storage: localFlowStorage,
    enabled: swipes && drawn,
  });
  const offered = typeof next === "object" ? next : null;
  const sweeps = leadsHome(next);
  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col"
      data-reveals-below={sweeps || undefined}
    >
      {sweeps ? (
        <div className="absolute inset-0">
          <TasksHomePreview
            copy={DrawnCopy.First}
            completedActionId={actionId}
            onDrawn={setDrawn}
          />
        </div>
      ) : null}
      <div
        ref={surface}
        className={cn(
          "relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white",
          // So the swept screen's edge reads against the page beneath.
          sweeps && "shadow-[0_8px_24px_rgba(0,0,0,0.12)]",
          fading && "opacity-0",
          REDUCED_MOTION,
        )}
        style={{ transition: SURFACE_FADE }}
        {...props}
      >
        {children}
        {offered || sweeps ? (
          <NextTaskCard
            key={offered?.action.id}
            next={offered}
            swipes={swipes}
            surface={surface}
            drawn={drawn}
            onDrawn={setDrawn}
            hint={hint}
            onOpen={offered ? offered.onOpen : onGoHome}
          />
        ) : null}
      </div>
    </div>
  );
}

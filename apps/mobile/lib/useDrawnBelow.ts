import {
  type NoNextTask,
  type OfferedTask,
} from "@alliance/shared/lib/useNextTask";
import { useState } from "react";

/** Whether the page the completion screen's card leads to has drawn beneath it, afresh for each page `next` leads to. */
export function useDrawnBelow(next: OfferedTask | NoNextTask) {
  const leadsTo = typeof next === "object" ? next.action.id : next;
  const [drawn, setDrawn] = useState<typeof leadsTo | null>(null);
  return {
    leadsTo,
    belowReady: drawn === leadsTo,
    onReady: () => setDrawn(leadsTo),
  };
}

import { koraActionReviewPath } from "@alliance/common/kora";
import {
  useInvalidateActions,
  useRecordActionRelation,
} from "@alliance/shared/lib/actionsListPage";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { currentSession } from "@alliance/shared/lib/sessionStores";
import {
  useReopenLeftTask,
  useTaskFlowReturn,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { useNextTask } from "@alliance/shared/lib/useNextTask";
import { useQueryClient } from "@tanstack/react-query";
import {
  router,
  useIsFocused,
  useLocalSearchParams,
  usePathname,
} from "expo-router";
import { useState } from "react";

/** Opens and closes the review modal of the Kora action `actionId`, and goes where each way out of it leads. */
export function useKoraReviewPanel({
  actionId,
  ready,
}: {
  actionId: number;
  /** Whether the review can open, for a member arriving from another task's next-task card. */
  ready: boolean;
}) {
  /** The web path the review modal shows, or null while it's closed. */
  const [open, setOpen] = useState<string | null>(null);
  /** Whether the member swiped into the review from another task's next-task card: it opens over the cover that left, and closes back to their tasks. */
  const [inPlace, setInPlace] = useState(false);
  const queryClient = useQueryClient();
  const invalidateActions = useInvalidateActions();
  const recordRelation = useRecordActionRelation();
  const { continueInto, continueHome } = useTaskFlowReturn();
  const pathname = usePathname();
  const isFocused = useIsFocused();
  const { id: pageActionId } = useLocalSearchParams<{ id?: string }>();
  useReopenLeftTask({
    actionId,
    onTaskPage: isFocused && pageActionId === String(actionId),
    ready,
    begin: () => setOpen(koraActionReviewPath(actionId)),
    onContinued: () => setInPlace(true),
  });
  // The page offers the next task by the same pick; loading it here too readies
  // the app's own copy of that task's first page, which shows after the swipe.
  useNextTask({
    finishedActionId: actionId,
    loads: open !== null,
    complete: false,
  });
  const leave = () => {
    setOpen(null);
    setInPlace(false);
    void queryClient.invalidateQueries({
      queryKey: queryKeys.koraActionProgress(actionId),
    });
    // The reviews may have completed the action or the member withdrawn from it.
    invalidateActions();
  };
  return {
    open,
    setOpen,
    inPlace,
    close: () => {
      leave();
      if (inPlace) router.dismissTo("/");
    },
    // A cover takes over from the review until the next task's flow opens.
    openTask: (nextActionId: number) => {
      continueInto(nextActionId);
      leave();
      router.push(`/actions/${nextActionId}`);
    },
    // A cover shows the tasks page while the review goes and the app moves there.
    goHome: () => {
      // The app's own list may not have the completion yet.
      recordRelation({
        actionId,
        relation: "completed",
        session: currentSession(queryClient),
      });
      continueHome();
      leave();
      if (pathname !== "/") router.dismissTo("/");
    },
  };
}

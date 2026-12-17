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
import { offerNext, useNextTask } from "@alliance/shared/lib/useNextTask";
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
  const onTaskPage = pageActionId === String(actionId);
  useReopenLeftTask({
    actionId,
    onTaskPage: isFocused && onTaskPage,
    ready,
    begin: () => setOpen(koraActionReviewPath(actionId)),
    onContinued: () => setInPlace(true),
  });
  const [over, setOver] = useState(false);
  const next = useNextTask({
    finishedActionId: actionId,
    loads: open !== null,
    complete: over,
  });
  const leave = () => {
    setOpen(null);
    setInPlace(false);
    setOver(false);
    void queryClient.invalidateQueries({
      queryKey: queryKeys.koraActionProgress(actionId),
    });
  };
  // A cover takes over from the review until the next task's flow opens.
  const openTask = (nextActionId: number) => {
    continueInto(nextActionId);
    leave();
    invalidateActions();
    router.push(`/actions/${nextActionId}`);
  };
  return {
    open,
    setOpen,
    inPlace,
    /** The member's next task, offered once the review page says it is `over`. */
    next: offerNext(next, openTask),
    onOver: setOver,
    close: () => {
      leave();
      // The reviews may have completed the action or the member withdrawn from it.
      invalidateActions();
      if (inPlace) router.dismissTo("/");
    },
    openInvites: () => {
      leave();
      invalidateActions();
      router.push("/invites");
    },
    openTaskPage: () => {
      leave();
      invalidateActions();
      if (!onTaskPage) router.push(`/actions/${actionId}`);
    },
    // A cover shows the tasks page while the review goes and the app moves there.
    goHome: () => {
      // The app's own list may not have the completion yet; recording it reloads the list.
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

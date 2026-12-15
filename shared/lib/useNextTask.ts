import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { type ActionDto } from "../client";
import { useActionsQuery } from "./actionsListPage";
import { orderTodoActions } from "./homePage";
import { queryKeys } from "./queryKeys";
import { useTaskForm } from "./useTaskForm";

export interface NextTask {
  action: ActionDto;
  /** The tasks still to do, this one included. */
  left: number;
}

/** A next task as the completion screen offers it. */
export type OfferedTask = NextTask & { onOpen: () => void };

export function nextTask(
  actions: ActionDto[],
  finishedActionId: number,
): NextTask | null {
  const todo = orderTodoActions(actions).filter(
    // A staff member's preview of an unpublished task isn't one to do next.
    (action) => action.id !== finishedActionId && !action.viewer?.staffPreview,
  );
  return todo[0] ? { action: todo[0], left: todo.length } : null;
}

/**
 * The task the tasks page would list first once `finishedActionId` leaves it,
 * passing over staff previews; null when none is left, and undefined while
 * that isn't known yet, so the screen never says all are done before it
 * knows.
 * The list reloads as the flow opens (`loads`), and the pick waits for that
 * load, so a list cached from before can't decide it. While the member works
 * on the task, the likely next task's form loads too. The pick is fixed once
 * `complete`, so a refetch can't swap the card under the member's finger,
 * and it is offered only once its form has loaded, so the page beneath the
 * card and the flow it opens are ready before a swipe.
 */
export function useNextTask(params: {
  finishedActionId: number;
  loads: boolean;
  complete: boolean;
}): NextTask | null | undefined {
  const { finishedActionId, loads, complete } = params;
  const queryClient = useQueryClient();
  const list = useActionsQuery({ enabled: loads });
  const [openedAt, setOpenedAt] = useState<number | null>(null);
  useEffect(() => {
    if (!loads) return setOpenedAt(null);
    setOpenedAt(Date.now());
    void queryClient.invalidateQueries({ queryKey: queryKeys.actions() });
  }, [loads, queryClient]);
  // A failed reload falls back to what is cached, rather than to nothing.
  const settled =
    openedAt !== null &&
    !list.isFetching &&
    Math.max(list.dataUpdatedAt, list.errorUpdatedAt) >= openedAt;
  const known = settled && list.data ? list.data : null;
  const likely = useMemo(
    () => (known ? nextTask(known, finishedActionId) : null),
    [known, finishedActionId],
  );

  const [picked, setPicked] = useState<{ next: NextTask | null } | null>(null);
  const picks = loads && complete;
  if (picks && picked === null && known) setPicked({ next: likely });
  if (!picks && picked !== null) setPicked(null);
  const next = picks ? picked?.next : likely;

  const nextFormId = next?.action.taskFormId ?? null;
  const form = useTaskForm(nextFormId, { enabled: nextFormId !== null });
  if (!loads) return null;
  if (!picks || !picked) return undefined;
  if (picked.next && nextFormId !== null && form.isPending) return undefined;
  return picked.next;
}

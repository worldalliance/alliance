import { withCount } from "@alliance/common/plural";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { type ActionDto } from "../client";
import { useActionsQuery } from "./actionsListPage";
import { isActionOptional } from "./actionUtils";
import { taskFlow } from "./copy";
import { orderTodoActions } from "./homePage";
import { getNextEvent } from "./largeActionCard";
import { queryKeys } from "./queryKeys";
import { timeLeft } from "./taskTimeInfo";
import { useAction } from "./useAction";
import { useTaskForm } from "./useTaskForm";

export interface NextTask {
  action: ActionDto;
  /** How many optional tasks are still to do, this one included if it is one. */
  optionalLeft: number;
}

/** A next task as the completion screen offers it. */
export type OfferedTask = NextTask & { onOpen: () => void };

/** What a completion screen has in place of a next task. */
export enum NoNextTask {
  /** The member has no task left. */
  NoneLeft = "noneLeft",
  /** Not known yet. */
  Pending = "pending",
  /** The screen offers none: its flow doesn't pick, or the task list couldn't load. */
  NotOffered = "notOffered",
}

/** `pick`, with `onOpen` opening its task. */
export const offerNext = (
  pick: NextTask | NoNextTask,
  onOpen: (actionId: number) => void,
): OfferedTask | NoNextTask =>
  typeof pick === "string"
    ? pick
    : { ...pick, onOpen: () => onOpen(pick.action.id) };

/** The end card's accessible name, shown when no task is left. */
export const END_CARD_NAME = `${taskFlow.allTasksCompleted}. ${taskFlow.exit}`;

export const nextTaskName = (next: NextTask): string =>
  `${taskFlow.nextTask}: ${next.action.name}`;

/** What the next-task card shows besides the title it is named by, for screen readers. */
export const describeNextTask = (next: NextTask): string => {
  const due = getNextEvent(next.action);
  return [
    next.action.project?.name,
    next.action.timeEstimate
      ? withCount(next.action.timeEstimate, "minute")
      : null,
    due ? timeLeft(due.date) : null,
    next.optionalLeft > 0 ? taskFlow.tasksLeft(next.optionalLeft) : null,
  ]
    .filter(Boolean)
    .join(". ");
};

export function nextTask(
  actions: ActionDto[],
  finishedActionId: number,
): NextTask | null {
  const todo = orderTodoActions(actions).filter(
    // A staff member's preview of an unpublished task isn't one to do next.
    (action) => action.id !== finishedActionId && !action.viewer?.staffPreview,
  );
  return todo[0]
    ? { action: todo[0], optionalLeft: todo.filter(isActionOptional).length }
    : null;
}

/**
 * The task the tasks page would list first once `finishedActionId` leaves it,
 * passing over staff previews, so the screen never says all are done before
 * it knows.
 * The list reloads as the flow opens (`loads`), and the pick waits for that
 * load, so a list cached from before can't decide it. While the member works
 * on the task, the likely next task's details and form load too. The pick is
 * fixed once `complete`, so a refetch can't swap the card under the member's
 * finger, and it is offered only once its details and form have loaded, so
 * the page beneath the card and the flow it opens are ready before a swipe.
 */
export function useNextTask(params: {
  finishedActionId: number;
  loads: boolean;
  complete: boolean;
}): NextTask | NoNextTask {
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

  const nextId = next?.action.id ?? null;
  const details = useAction(nextId, { enabled: nextId !== null });
  const nextFormId = next?.action.taskFormId ?? null;
  const form = useTaskForm(nextFormId, { enabled: nextFormId !== null });
  if (!loads) return NoNextTask.NotOffered;
  if (!picks) return NoNextTask.Pending;
  if (settled && !list.data) return NoNextTask.NotOffered;
  if (!picked) return NoNextTask.Pending;
  if (!picked.next) return NoNextTask.NoneLeft;
  if (details.isPending || (nextFormId !== null && form.isPending)) {
    return NoNextTask.Pending;
  }
  return picked.next;
}

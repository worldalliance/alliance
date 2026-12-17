import { withCount } from "@alliance/common/plural";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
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
  /** The screen offers none: its flow doesn't pick, or the list or the task couldn't load. */
  NotOffered = "notOffered",
}

const LEADS_HOME: Record<NoNextTask, boolean> = {
  [NoNextTask.NoneLeft]: true,
  [NoNextTask.Pending]: false,
  [NoNextTask.NotOffered]: false,
};

/** Whether the completion screen shows the end card, which carries it away over the tasks page. */
export const leadsHome = (next: NextTask | NoNextTask): next is NoNextTask =>
  typeof next === "string" && LEADS_HOME[next];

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

/** The next-task card's whole accessible name in the app, whose hints VoiceOver skips when they are turned off. */
export const describedNextTaskName = (next: NextTask): string =>
  [nextTaskName(next), describeNextTask(next)].filter(Boolean).join(". ");

const todoAfter = (actions: ActionDto[], finishedActionId: number) =>
  orderTodoActions(actions).filter(
    // A staff member's preview of an unpublished task isn't one to do next.
    (action) => action.id !== finishedActionId && !action.viewer?.staffPreview,
  );

export function nextTask(
  actions: ActionDto[],
  finishedActionId: number,
): NextTask | null {
  const todo = todoAfter(actions, finishedActionId);
  return todo[0]
    ? { action: todo[0], optionalLeft: todo.filter(isActionOptional).length }
    : null;
}

/**
 * The task the tasks page would list first once `finishedActionId` leaves it,
 * passing over staff previews.
 * The list reloads as the flow opens (`loads`), and the likely next task's
 * details and form load while the member works on the task. Once `complete`,
 * a task found stays the pick while the list still has it, so a refetch can't
 * swap the card under the member's finger, and is offered once its details
 * and form have loaded. None left is said only after a reload since completing
 * succeeds, as a task may have been assigned meanwhile, and only until the
 * list has one.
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
  // A failed reload falls back to a task in the cached list.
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
  const [completedAt, setCompletedAt] = useState<number | null>(null);
  const picks = loads && complete;
  const confirmedEmpty =
    completedAt !== null &&
    !list.isFetching &&
    list.isSuccess &&
    list.dataUpdatedAt >= completedAt;
  const stillListed = (id: number) =>
    known === null ||
    todoAfter(known, finishedActionId).some((action) => action.id === id);
  const stands =
    picked !== null &&
    (picked.next ? stillListed(picked.next.action.id) : likely === null);
  if (picks && !stands && (likely || confirmedEmpty)) {
    setPicked({ next: likely });
  }
  if (!picks && picked !== null) setPicked(null);
  useEffect(() => {
    if (!picks) return setCompletedAt(null);
    setCompletedAt(Date.now());
    const queryKey = queryKeys.actions();
    // A first load still running would be joined rather than restarted, and
    // its answer may be from before the task was completed.
    void queryClient
      .cancelQueries({ queryKey, exact: true })
      .then(() => queryClient.invalidateQueries({ queryKey }));
  }, [picks, queryClient]);
  const next = picks ? picked?.next : likely;

  const nextId = next?.action.id ?? null;
  const details = useAction(nextId, { enabled: nextId !== null });
  const nextFormId = next?.action.taskFormId ?? null;
  const form = useTaskForm(nextFormId, { enabled: nextFormId !== null });
  const retryFailed = useRef(() => {});
  retryFailed.current = () => {
    for (const query of [details, form]) {
      if (query.isError && query.data === undefined) void query.refetch();
    }
  };
  useEffect(() => {
    if (picks) retryFailed.current();
  }, [picks]);
  if (!loads) return NoNextTask.NotOffered;
  if (!picks) return NoNextTask.Pending;
  if (!picked) {
    // Stays so while a failed list loads again.
    return completedAt !== null && list.errorUpdatedAt >= completedAt
      ? NoNextTask.NotOffered
      : NoNextTask.Pending;
  }
  if (!picked.next) return NoNextTask.NoneLeft;
  const missing = [details, ...(nextFormId === null ? [] : [form])].filter(
    (query) => query.data === undefined,
  );
  if (missing.length === 0) return picked.next;
  // A preview mounted without them would load them again as it mounts, and
  // each failure would unmount it.
  return missing.some((query) => query.errorUpdatedAt > 0)
    ? NoNextTask.NotOffered
    : NoNextTask.Pending;
}

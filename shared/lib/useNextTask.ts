import { withCount } from "@alliance/common/plural";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { type ActionDto } from "../client";
import { invalidateActions, useActionsQuery } from "./actionsListPage";
import { isActionOptional } from "./actionUtils";
import { taskFlow } from "./copy";
import { orderTodoActions } from "./homePage";
import { getNextEvent } from "./largeActionCard";
import { queryKeys } from "./queryKeys";
import { timeLeft } from "./taskTimeInfo";
import { useAction } from "./useAction";
import { useTaskForm } from "./useTaskForm";

/** Which tasks the card counts: required ones while any are left, then optional ones. */
export enum TasksLeftKind {
  Required = "required",
  Optional = "optional",
}

export interface NextTask {
  action: ActionDto;
  /** How many tasks of `kind` are still to do, this one included. */
  left: { kind: TasksLeftKind; count: number };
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
export const leadsHome = (next: NextTask | NoNextTask): boolean =>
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

export const nextTaskName = ({ action }: Pick<NextTask, "action">): string =>
  `${taskFlow.nextTask}: ${action.name}`;

const TASKS_LEFT: Record<TasksLeftKind, (count: number) => string> = {
  [TasksLeftKind.Required]: taskFlow.requiredTasksLeft,
  [TasksLeftKind.Optional]: taskFlow.optionalTasksLeft,
};

/** How many tasks are left, as the card says it. */
export const tasksLeft = ({ left }: NextTask): string =>
  TASKS_LEFT[left.kind](left.count);

/** What the next-task card shows besides the title it is named by, for screen readers. */
export const describeNextTask = (next: NextTask): string => {
  const due = getNextEvent(next.action);
  return [
    next.action.project?.name,
    next.action.timeEstimate
      ? withCount(next.action.timeEstimate, "minute")
      : null,
    due ? timeLeft(due.date) : null,
    tasksLeft(next),
  ]
    .filter(Boolean)
    .join(". ");
};

/** The next-task card's whole accessible name in the app, whose hints VoiceOver skips when they are turned off. */
export const describedNextTaskName = (next: NextTask): string =>
  [nextTaskName(next), describeNextTask(next)].filter(Boolean).join(". ");

enum NextTaskRank {
  Required = 0,
  Onboarding = 1,
  Optional = 2,
}

const nextTaskRank = (action: ActionDto): NextTaskRank =>
  isActionOptional(action)
    ? NextTaskRank.Optional
    : action.onboarding
      ? NextTaskRank.Onboarding
      : NextTaskRank.Required;

/** The tasks page's order, regrouped as required, then onboarding, then optional. */
const todoAfter = (actions: ActionDto[], finishedActionId: number) =>
  orderTodoActions(actions)
    .filter(
      // A staff member's preview of an unpublished task isn't one to do next.
      (action) =>
        action.id !== finishedActionId && !action.viewer?.staffPreview,
    )
    .sort((a, b) => nextTaskRank(a) - nextTaskRank(b));

const countLeft = (todo: ActionDto[]): NextTask["left"] => {
  const required = todo.filter((action) => !isActionOptional(action)).length;
  return required > 0
    ? { kind: TasksLeftKind.Required, count: required }
    : { kind: TasksLeftKind.Optional, count: todo.length };
};

/** The task `offeredId` while it is still to do, else the first one to do. */
export function nextTask(params: {
  actions: ActionDto[];
  finishedActionId: number;
  offeredId?: number | null;
}): NextTask | null {
  const todo = todoAfter(params.actions, params.finishedActionId);
  const action = todo.find(({ id }) => id === params.offeredId) ?? todo[0];
  return action ? { action, left: countLeft(todo) } : null;
}

type ListAnswers = { loaded: number; failed: number };

/** How often the task list has loaded and failed. Counts rather than times, as two answers can share a millisecond. */
const listAnswers = (queryClient: QueryClient): ListAnswers => {
  const state = queryClient.getQueryState(queryKeys.actions());
  return {
    loaded: state?.dataUpdateCount ?? 0,
    failed: state?.errorUpdateCount ?? 0,
  };
};

/**
 * The task the tasks page would list first once `finishedActionId` leaves it,
 * passing over staff previews.
 * The list reloads as the flow opens (`loads`), and the likely next task's
 * details and form load while the member works on the task. The pick is made
 * from a reload since `complete`, as a task may have been assigned meanwhile,
 * or from the list as it was if that reload fails, which can't say none are
 * left. It then stays on the same task while the list has it, so a refetch
 * can't swap the card under the member's finger, and everything else about it
 * follows the list.
 */
export function useNextTask(params: {
  finishedActionId: number;
  loads: boolean;
  complete: boolean;
}): NextTask | NoNextTask {
  const { finishedActionId, loads, complete } = params;
  const queryClient = useQueryClient();
  const list = useActionsQuery({ enabled: loads });
  useEffect(() => {
    if (loads) invalidateActions(queryClient);
  }, [loads, queryClient]);

  const picks = loads && complete;
  const [before, setBefore] = useState<ListAnswers | null>(null);
  useEffect(() => {
    if (!picks) return setBefore(null);
    let live = true;
    // A first load still running would be joined rather than restarted, and
    // its answer may be from before the task was completed.
    void queryClient
      .cancelQueries({ queryKey: queryKeys.actions(), exact: true })
      .then(() => {
        if (!live) return;
        setBefore(listAnswers(queryClient));
        invalidateActions(queryClient);
      });
    return () => {
      live = false;
    };
  }, [picks, queryClient]);
  // Reading `isFetching` renders this on every answer, even one that changes
  // nothing else about the list.
  void list.isFetching;
  const now = listAnswers(queryClient);
  const asked = picks && before !== null;
  const reloaded = asked && now.loaded > before.loaded;
  const picked = reloaded || (asked && now.failed > before.failed);

  const [offeredId, setOfferedId] = useState<number | null>(null);
  const next = useMemo(
    () =>
      // A disabled list still has what's cached, which would load a next task
      // for a flow that offers none.
      loads
        ? nextTask({ actions: list.data ?? [], finishedActionId, offeredId })
        : null,
    [loads, list.data, finishedActionId, offeredId],
  );
  const nextId = next?.action.id ?? null;
  const nowOffered = picked ? nextId : null;
  if (offeredId !== nowOffered) setOfferedId(nowOffered);

  const details = useAction(nextId, { enabled: nextId !== null });
  const nextFormId = next?.action.taskFormId ?? null;
  const form = useTaskForm(nextFormId, { enabled: nextFormId !== null });
  const retryForm = useRef(() => {});
  retryForm.current = () => {
    if (form.isError && form.data === undefined) void form.refetch();
  };
  useEffect(() => {
    if (picks) retryForm.current();
  }, [picks]);

  if (!loads) return NoNextTask.NotOffered;
  if (!picked) return NoNextTask.Pending;
  if (!next) return reloaded ? NoNextTask.NoneLeft : NoNextTask.NotOffered;
  const missing = [details, ...(nextFormId === null ? [] : [form])].filter(
    (query) => query.data === undefined,
  );
  if (missing.length === 0) return next;
  // A preview mounted without them would load them again as it mounts, and
  // each failure would unmount it.
  return missing.some((query) => query.errorUpdatedAt > 0)
    ? NoNextTask.NotOffered
    : NoNextTask.Pending;
}

import { memberActionPhase } from "@alliance/common/actionEvent";
import type {
  ActionEventDto,
  ActionUpdateDto,
  GeneralUpdateDto,
  ProjectPageContentDto,
  ProjectPageTaskDto,
} from "../client";

export enum ProjectTimelineItemKind {
  /** A task, at its "Members taking action" launch. */
  Task = "task",
  /** A later event of a task: its deadline, or staff, experts or a resolution taking over. */
  TaskEvent = "task_event",
  /** Staff relaunching an always-on task. */
  TaskRelaunch = "task_relaunch",
  /** An action update on no shown event of its task. */
  Update = "update",
  GeneralUpdate = "general_update",
}

type TaskItem = {
  kind: ProjectTimelineItemKind.Task;
  key: string;
  /** Null for a task that hasn't launched, which only staff see. */
  date: string | null;
  task: ProjectPageTaskDto;
  launch: ActionEventDto | null;
  updates: ActionUpdateDto[];
  /** The task the page opened on: the one whose variants include the URL's action. */
  open: boolean;
};

type TaskEventItem = {
  kind: ProjectTimelineItemKind.TaskEvent;
  key: string;
  date: string;
  task: ProjectPageTaskDto;
  event: ActionEventDto;
  updates: ActionUpdateDto[];
};

type TaskRelaunchItem = {
  kind: ProjectTimelineItemKind.TaskRelaunch;
  key: string;
  date: string;
  task: ProjectPageTaskDto;
};

type UpdateItem = {
  kind: ProjectTimelineItemKind.Update;
  key: string;
  date: string;
  task: ProjectPageTaskDto;
  update: ActionUpdateDto;
};

type GeneralUpdateItem = {
  kind: ProjectTimelineItemKind.GeneralUpdate;
  key: string;
  date: string;
  generalUpdate: GeneralUpdateDto;
};

export type ProjectTimelineItem =
  | TaskItem
  | TaskEventItem
  | TaskRelaunchItem
  | UpdateItem
  | GeneralUpdateItem;

export type ProjectTimeline = {
  /** Oldest first; unlaunched tasks last. */
  items: ProjectTimelineItem[];
  /** The latest item that has happened, the timeline's current point; -1 when none has. */
  highlightedIndex: number;
  /** The open task's item. */
  openIndex: number;
};

const KIND_ORDER: Record<ProjectTimelineItemKind, number> = {
  [ProjectTimelineItemKind.Task]: 0,
  [ProjectTimelineItemKind.TaskEvent]: 1,
  [ProjectTimelineItemKind.TaskRelaunch]: 2,
  [ProjectTimelineItemKind.Update]: 3,
  [ProjectTimelineItemKind.GeneralUpdate]: 4,
};

const time = (date: string | null) =>
  date === null ? Infinity : new Date(date).getTime();

function taskItems(params: {
  task: ProjectPageTaskDto;
  open: boolean;
  now: Date;
}): ProjectTimelineItem[] {
  const { task, open, now } = params;
  const { action } = task;
  const launch = memberActionPhase(action.events).event;
  const later = action.events.filter(
    (event) =>
      event.newStatus !== "member_action" && event.newStatus !== "planned",
  );
  const updates = action.updates.filter(
    (update) => time(update.date) <= now.getTime(),
  );
  const shownEventIds = new Set([
    ...(launch ? [launch.id] : []),
    ...later.map((event) => event.id),
  ]);
  const updatesOn = (eventId: number) =>
    updates.filter((update) => update.associatedEventId === eventId);
  const key = `task-${task.actionIds[0]}`;
  return [
    {
      kind: ProjectTimelineItemKind.Task,
      key,
      date: launch?.date ?? null,
      task,
      launch,
      updates: launch ? updatesOn(launch.id) : [],
      open,
    },
    ...later.map(
      (event): TaskEventItem => ({
        kind: ProjectTimelineItemKind.TaskEvent,
        key: `${key}-event-${event.id}`,
        date: event.date,
        task,
        event,
        updates: updatesOn(event.id),
      }),
    ),
    ...(action.availability === "always_on" ? action.relaunchedAt : []).map(
      (date, i): TaskRelaunchItem => ({
        kind: ProjectTimelineItemKind.TaskRelaunch,
        key: `${key}-relaunch-${i}`,
        date,
        task,
      }),
    ),
    ...updates
      .filter(
        (update) =>
          update.associatedEventId == null ||
          !shownEventIds.has(update.associatedEventId),
      )
      .map(
        (update): UpdateItem => ({
          kind: ProjectTimelineItemKind.Update,
          key: `update-${update.id}`,
          date: update.date,
          task,
          update,
        }),
      ),
  ];
}

/** The project page's timeline, which web and mobile both render. */
export function buildProjectTimeline(params: {
  content: ProjectPageContentDto;
  openActionId: number;
  now: Date;
}): ProjectTimeline {
  const { content, openActionId, now } = params;
  const items = [
    ...content.tasks.flatMap((task) =>
      taskItems({ task, open: task.actionIds.includes(openActionId), now }),
    ),
    ...content.generalUpdates.flatMap((generalUpdate): GeneralUpdateItem[] =>
      generalUpdate.startDate === null
        ? []
        : [
            {
              kind: ProjectTimelineItemKind.GeneralUpdate,
              key: `general-update-${generalUpdate.id}`,
              date: generalUpdate.startDate,
              generalUpdate,
            },
          ],
    ),
  ].sort(
    (a, b) =>
      time(a.date) - time(b.date) ||
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
      a.key.localeCompare(b.key),
  );
  const highlightedIndex =
    items.filter((item) => time(item.date) <= now.getTime()).length - 1;
  const openIndex = items.findIndex(
    (item) => item.kind === ProjectTimelineItemKind.Task && item.open,
  );
  if (openIndex === -1) {
    throw new Error(`action ${openActionId} is in none of the page's tasks`);
  }
  return { items, highlightedIndex, openIndex };
}

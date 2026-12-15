import { memberActionPhase } from "@alliance/common/actionEvent";
import { getImageSource } from "src/images/images.service";
import type { ActionDto } from "./dto/action.dto";
import type { Action } from "./entities/action.entity";
import type { GeneralUpdate } from "./entities/general-update.entity";
import type { ProjectTask } from "./entities/project-task.entity";
import type { Project } from "./entities/project.entity";
import { ViewerActionRelation } from "./user-action-status";

export type ProjectPageAction = Pick<
  Action,
  "id" | "name" | "usersJoined" | "projectTaskId"
> & { projectTask?: Pick<ProjectTask, "name" | "membersJoined"> | null };

/** A task as the viewer sees it, before its open variant's DTO is fetched. */
export type PlannedTask = {
  /** Null for an action outside any project, or one the backfill hasn't grouped yet. */
  id: number | null;
  name: string;
  actionIds: number[];
  membersJoined: number;
  /** The variant the viewer sees: the one they're assigned or took part in, else the one the URL names, else the earliest launched. */
  shownActionId: number;
};

/** What planning reads of a variant's DTO. */
export type PlannableAction = Pick<ActionDto, "id" | "name" | "usersJoined"> & {
  events: { date: Date | string; newStatus: string }[];
  viewer?: { assigned: boolean; relation: ViewerActionRelation };
};

const launchTime = (action: PlannableAction): number => {
  const launch = memberActionPhase(action.events).event;
  return launch ? new Date(launch.date).getTime() : Infinity;
};

const takesPart = (action: PlannableAction) =>
  action.viewer !== undefined &&
  (action.viewer.assigned ||
    action.viewer.relation !== ViewerActionRelation.None);

/**
 * The project's tasks the viewer sees, oldest launch first. A task shows when
 * the viewer's feed lists one of its variants, and the URL's task always does.
 */
export function planProjectTasks(params: {
  urlAction: PlannableAction;
  projectActions: ProjectPageAction[];
  feed: PlannableAction[];
}): PlannedTask[] {
  const { urlAction, projectActions, feed } = params;
  const listed = new Map(feed.map((action) => [action.id, action]));
  listed.set(urlAction.id, listed.get(urlAction.id) ?? urlAction);

  const groups = new Map<string, ProjectPageAction[]>();
  for (const action of projectActions) {
    const key =
      action.projectTaskId === null
        ? `action:${action.id}`
        : `task:${action.projectTaskId}`;
    groups.set(key, [...(groups.get(key) ?? []), action]);
  }
  if (projectActions.length === 0) {
    groups.set(`action:${urlAction.id}`, [
      {
        id: urlAction.id,
        name: urlAction.name,
        usersJoined: urlAction.usersJoined,
        projectTaskId: null,
      },
    ]);
  }

  const planned: { task: PlannedTask; shown: PlannableAction }[] = [];
  for (const variants of groups.values()) {
    const visible = variants
      .flatMap((variant) => listed.get(variant.id) ?? [])
      .sort((a, b) => launchTime(a) - launchTime(b) || a.id - b.id);
    if (visible.length === 0) continue;
    const shown =
      visible.find((v) => v.id === urlAction.id && takesPart(v)) ??
      visible.find(takesPart) ??
      visible.find((v) => v.id === urlAction.id) ??
      visible[0];
    const [first] = variants;
    planned.push({
      shown,
      task: {
        id: first.projectTaskId,
        name: first.projectTask?.name ?? first.name,
        actionIds: variants.map((variant) => variant.id).sort((a, b) => a - b),
        membersJoined: first.projectTask?.membersJoined ?? first.usersJoined,
        shownActionId: shown.id,
      },
    });
  }
  return planned
    .sort(
      (a, b) =>
        launchTime(a.shown) - launchTime(b.shown) ||
        a.task.actionIds[0] - b.task.actionIds[0],
    )
    .map(({ task }) => task);
}

export type ProjectPageTask = Omit<PlannedTask, "shownActionId"> & {
  action: ActionDto;
  membersCompleted: number;
};

export type ProjectPageHeader = {
  id: number | null;
  name: string;
  summary: string;
  image: string | null;
};

/** The project's own summary and image, each falling back to the latest launched task's, or the open action's before any launch. */
export function projectPageHeader(params: {
  project: Pick<Project, "id" | "name" | "summary" | "image"> | null;
  tasks: ProjectPageTask[];
  openAction: ActionDto;
  now: Date;
}): ProjectPageHeader {
  const { project, tasks, openAction, now } = params;
  const latestLaunched =
    tasks
      .map((task) => task.action)
      .filter((action) => launchTime(action) <= now.getTime())
      .sort((a, b) => launchTime(b) - launchTime(a))[0] ?? openAction;
  return {
    id: project?.id ?? null,
    name: project?.name ?? openAction.name,
    summary: project?.summary ?? latestLaunched.shortDescription,
    image: project?.image
      ? getImageSource(project.image)
      : latestLaunched.image,
  };
}

/** Members whose latest terminal activity on any of the task's variants is a completion, each counted once. */
export function uniqueCompleters(params: {
  actionIds: number[];
  completions: { userId: number; actionId: number }[];
}): number {
  const ids = new Set(params.actionIds);
  return new Set(
    params.completions
      .filter((completion) => ids.has(completion.actionId))
      .map((completion) => completion.userId),
  ).size;
}

export type ProjectPage =
  | { projectLayout: false; openAction: ActionDto }
  | {
      projectLayout: true;
      openAction: ActionDto;
      header: ProjectPageHeader;
      tasks: ProjectPageTask[];
      generalUpdates: GeneralUpdate[];
    };

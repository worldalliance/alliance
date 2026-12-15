import type {
  ProjectPageContentDto,
  ProjectPageTaskDto,
} from "@alliance/shared/client";
import { getCompletedPercentage } from "@alliance/shared/lib/actionCompletedBarWithInfo";
import { parseGeneralUpdate } from "@alliance/shared/lib/generalUpdates";
import {
  buildProjectTimeline,
  ProjectTimelineItemKind,
  type ProjectTimelineItem,
} from "@alliance/shared/lib/projectTimeline";
import { formatTime } from "@alliance/shared/lib/utils";
import { cn } from "@alliance/shared/styles/util";
import ActionUpdateCard from "@alliance/sharedweb/ui/ActionUpdateCard";
import CompletedBar from "@alliance/sharedweb/ui/CompletedBar";
import LargeGeneralUpdateCard from "@alliance/sharedweb/ui/LargeGeneralUpdateCard";
import { useMemo, type ReactNode } from "react";
import { href, Link } from "react-router";
import Timeline from "../system/Timeline";
import { projectPageCopy } from "./projectPageCopy";

const relativeTime = (date: string) =>
  formatTime(new Date(date), { addSuffix: true });

const taskHref = (task: ProjectPageTaskDto) =>
  href("/actions/:id", { id: task.action.id.toString() });

function TaskProgress({ task }: { task: ProjectPageTaskDto }) {
  const { labelString, percentage } = getCompletedPercentage(
    {
      onboarding: false,
      optional: task.action.optional,
      usersJoined: task.membersJoined,
    },
    { count: task.membersCompleted, isError: false },
  );
  if (percentage === null) return null;
  return (
    <div className="flex flex-col gap-y-1 max-w-md">
      <p className="text-sm text-zinc-600">{labelString}</p>
      <CompletedBar percentage={percentage} dark height="h-2" />
    </div>
  );
}

function ItemTitle({
  highlighted,
  date,
  children,
}: {
  highlighted: boolean;
  date: string | null;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-row flex-wrap items-baseline gap-x-2 mt-px">
      <div className={cn("font-medium", highlighted && "text-green")}>
        {children}
      </div>
      <p className="text-zinc-500">
        {date === null ? projectPageCopy.notLaunched : relativeTime(date)}
      </p>
    </div>
  );
}

function TaskLink({ task }: { task: ProjectPageTaskDto }) {
  return (
    <Link to={taskHref(task)} className="text-sm text-link self-start">
      {task.name}
    </Link>
  );
}

function TaskItem({
  item,
  highlighted,
  openTask,
}: {
  item: Extract<ProjectTimelineItem, { kind: ProjectTimelineItemKind.Task }>;
  highlighted: boolean;
  openTask: ReactNode;
}) {
  const { task } = item;
  return (
    <div className="flex flex-col gap-y-2">
      <ItemTitle highlighted={highlighted} date={item.date}>
        {item.open ? (
          <h2 className="text-title-small">{task.name}</h2>
        ) : (
          <Link to={taskHref(task)} className="hover:underline">
            {task.name}
          </Link>
        )}
      </ItemTitle>
      {task.action.availability === "always_on" && (
        <p className="self-start text-sm bg-zinc-100 rounded px-2 py-0.5">
          {projectPageCopy.alwaysOn}
        </p>
      )}
      <TaskProgress task={task} />
      {item.updates.map((update) => (
        <ActionUpdateCard key={update.id} update={update} border />
      ))}
      {item.open && <div className="mt-4">{openTask}</div>}
    </div>
  );
}

function TimelineEntry({
  item,
  highlighted,
  openTask,
}: {
  item: ProjectTimelineItem;
  highlighted: boolean;
  openTask: ReactNode;
}) {
  switch (item.kind) {
    case ProjectTimelineItemKind.Task:
      return (
        <TaskItem item={item} highlighted={highlighted} openTask={openTask} />
      );
    case ProjectTimelineItemKind.TaskEvent:
      return (
        <div className="flex flex-col gap-y-2">
          <ItemTitle highlighted={highlighted} date={item.date}>
            {item.event.title}
          </ItemTitle>
          <TaskLink task={item.task} />
          {item.event.description && (
            <p className="text-zinc-500 text-sm">{item.event.description}</p>
          )}
          {item.updates.map((update) => (
            <ActionUpdateCard key={update.id} update={update} border />
          ))}
        </div>
      );
    case ProjectTimelineItemKind.TaskRelaunch:
      return (
        <div className="flex flex-col gap-y-2">
          <ItemTitle highlighted={highlighted} date={item.date}>
            {projectPageCopy.relaunched}
          </ItemTitle>
          <TaskLink task={item.task} />
        </div>
      );
    case ProjectTimelineItemKind.Update:
      return (
        <div className="flex flex-col gap-y-2">
          <TaskLink task={item.task} />
          <ActionUpdateCard update={item.update} border />
        </div>
      );
    case ProjectTimelineItemKind.GeneralUpdate:
      return <GeneralUpdateEntry item={item} highlighted={highlighted} />;
    default:
      throw new Error(`unknown timeline item: ${item satisfies never}`);
  }
}

function GeneralUpdateEntry({
  item,
  highlighted,
}: {
  item: Extract<
    ProjectTimelineItem,
    { kind: ProjectTimelineItemKind.GeneralUpdate }
  >;
  highlighted: boolean;
}) {
  const generalUpdate = useMemo(
    () => parseGeneralUpdate(item.generalUpdate),
    [item.generalUpdate],
  );
  return (
    <div className="flex flex-col gap-y-2">
      <ItemTitle highlighted={highlighted} date={item.date}>
        {projectPageCopy.generalUpdate}
      </ItemTitle>
      <LargeGeneralUpdateCard
        id={generalUpdate.id}
        title={generalUpdate.name}
        schema={generalUpdate.schema}
      />
    </div>
  );
}

/** The project's tasks, events and updates, oldest first, with `openTask`
 * expanded under the task the page opened on. */
export default function ProjectTimeline({
  content,
  openActionId,
  openTask,
}: {
  content: ProjectPageContentDto;
  openActionId: number;
  openTask: ReactNode;
}) {
  const { items, highlightedIndex } = useMemo(
    () => buildProjectTimeline({ content, openActionId, now: new Date() }),
    [content, openActionId],
  );
  return (
    <section className="flex flex-col w-full">
      <h2 className="text-title-small mb-4">{projectPageCopy.timeline}</h2>
      <Timeline currentIdx={highlightedIndex} ringColor="var(--color-page)">
        {items.map((item, index) => (
          <TimelineEntry
            key={item.key}
            item={item}
            highlighted={index === highlightedIndex}
            openTask={openTask}
          />
        ))}
      </Timeline>
    </section>
  );
}

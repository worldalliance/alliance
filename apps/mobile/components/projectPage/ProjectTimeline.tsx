import { GeneralUpdateDto, ProjectPageTaskDto } from "@alliance/shared/client";
import { parseGeneralUpdate } from "@alliance/shared/lib/generalUpdates";
import {
  ProjectTimeline as ProjectTimelineData,
  ProjectTimelineItem,
  ProjectTimelineItemKind,
} from "@alliance/shared/lib/projectTimeline";
import { formatTime } from "@alliance/shared/lib/utils";
import { router } from "expo-router";
import { ReactNode, Ref, useMemo } from "react";
import { Pressable, View } from "react-native";
import ActionUpdateCard from "../ActionUpdateCard";
import DisplayOnlyRenderer from "../DisplayOnlyRenderer";
import Text, { FontWeight } from "../system/Text";
import Timeline from "../system/Timeline";
import TimelineItem from "../system/TimelineItem";
import { projectPageCopy } from "./copy";
import ProjectTaskItem from "./ProjectTaskItem";

const relativeTime = (date: string) =>
  formatTime(new Date(date), { addSuffix: true });

function GeneralUpdateItem({
  generalUpdate,
  highlighted,
}: {
  generalUpdate: GeneralUpdateDto;
  highlighted: boolean;
}) {
  const { schema } = useMemo(
    () => parseGeneralUpdate(generalUpdate),
    [generalUpdate],
  );
  return (
    <View className="border border-zinc-200 rounded-sm overflow-hidden">
      <View className="p-3 bg-zinc-50 border-b border-zinc-200">
        <Text
          className={highlighted ? "text-green" : "text-zinc-900"}
          weight={FontWeight.Medium}
        >
          {generalUpdate.name}
        </Text>
        {generalUpdate.startDate && (
          <Text className="text-zinc-500">
            {relativeTime(generalUpdate.startDate)}
          </Text>
        )}
      </View>
      <View className="p-3 bg-white">
        <DisplayOnlyRenderer
          schema={schema}
          content={{ generalUpdateId: generalUpdate.id }}
        />
      </View>
    </View>
  );
}

function TaskLink({ task }: { task: ProjectPageTaskDto }) {
  return (
    <Pressable
      onPress={() => router.push(`/actions/${task.action.id}`)}
      accessibilityRole="link"
      hitSlop={8}
      className="self-start active:opacity-70"
    >
      <Text className="text-zinc-500 text-sm underline">{task.name}</Text>
    </Pressable>
  );
}

interface ProjectTimelineProps {
  timeline: ProjectTimelineData;
  /** Rendered inside the open task. */
  openContent: ReactNode;
  openItemRef: Ref<View> | undefined;
}

export default function ProjectTimeline({
  timeline,
  openContent,
  openItemRef,
}: ProjectTimelineProps) {
  const openTask = timeline.items[timeline.openIndex];
  const taskLabel = (task: ProjectPageTaskDto) =>
    openTask.kind === ProjectTimelineItemKind.Task &&
    task.actionIds[0] === openTask.task.actionIds[0] ? (
      <Text className="text-zinc-500 text-sm">{task.name}</Text>
    ) : (
      <TaskLink task={task} />
    );

  const renderItem = (item: ProjectTimelineItem, index: number) => {
    const highlighted = index === timeline.highlightedIndex;
    switch (item.kind) {
      case ProjectTimelineItemKind.Task:
        return (
          <View key={item.key} ref={item.open ? openItemRef : undefined}>
            <ProjectTaskItem
              task={item.task}
              launch={item.launch}
              highlighted={highlighted}
              open={item.open}
            >
              {item.open && openContent}
              {item.updates.length > 0 && (
                <View className="gap-y-1.5">
                  {item.updates.map((update) => (
                    <ActionUpdateCard key={update.id} update={update} />
                  ))}
                </View>
              )}
            </ProjectTaskItem>
          </View>
        );
      case ProjectTimelineItemKind.TaskEvent:
        return (
          <TimelineItem
            key={item.key}
            label={taskLabel(item.task)}
            title={item.event.title}
            description={item.event.description}
            highlighted={highlighted}
            time={relativeTime(item.date)}
            updates={item.updates}
          />
        );
      case ProjectTimelineItemKind.TaskRelaunch:
        return (
          <TimelineItem
            key={item.key}
            label={taskLabel(item.task)}
            title={projectPageCopy.relaunched}
            description=""
            highlighted={highlighted}
            time={relativeTime(item.date)}
          />
        );
      case ProjectTimelineItemKind.Update:
        return (
          <View key={item.key} className="gap-y-1">
            {taskLabel(item.task)}
            <ActionUpdateCard update={item.update} />
          </View>
        );
      case ProjectTimelineItemKind.GeneralUpdate:
        return (
          <GeneralUpdateItem
            key={item.key}
            generalUpdate={item.generalUpdate}
            highlighted={highlighted}
          />
        );
      default:
        throw new Error(`unknown timeline item: ${item satisfies never}`);
    }
  };

  return (
    <Timeline currentIdx={timeline.highlightedIndex}>
      {timeline.items.map(renderItem)}
    </Timeline>
  );
}

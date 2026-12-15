import { ActionEventDto, ProjectPageTaskDto } from "@alliance/shared/client";
import { getCompletedPercentage } from "@alliance/shared/lib/actionCompletedBarWithInfo";
import { formatTime } from "@alliance/shared/lib/utils";
import { cn } from "@alliance/shared/styles/util";
import { router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { ReactNode } from "react";
import { Pressable, View } from "react-native";
import Badge, { BadgeColor, BadgeSize } from "../system/Badge";
import ProgressBar from "../system/ProgressBar";
import Text, { FontFamily, FontWeight } from "../system/Text";
import { projectPageCopy } from "./copy";

interface ProjectTaskItemProps {
  task: ProjectPageTaskDto;
  launch: ActionEventDto | null;
  highlighted: boolean;
  /** The task the page is open on expands in place; any other links to its page. */
  open: boolean;
  /** Shown under the task: the open task's content, then its launch updates. */
  children?: ReactNode;
}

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
    <View className="mt-2 gap-y-1.5">
      <Text className="text-zinc-500 text-sm">{labelString}</Text>
      <ProgressBar percentage={percentage} />
    </View>
  );
}

export default function ProjectTaskItem({
  task,
  launch,
  highlighted,
  open,
  children,
}: ProjectTaskItemProps) {
  const summary = (
    <View>
      <Text
        className={highlighted ? "text-green" : "text-zinc-500"}
        weight={highlighted ? FontWeight.Medium : undefined}
      >
        {launch
          ? `${launch.title} · ${formatTime(new Date(launch.date), { addSuffix: true })}`
          : projectPageCopy.notLaunched}
      </Text>
      <View className="flex-row flex-wrap items-center gap-x-2 gap-y-1 mt-1">
        <Text
          className={cn("text-zinc-900 shrink", open ? "text-2xl" : "text-lg")}
          family={FontFamily.Serif}
          weight={FontWeight.Semibold}
          accessibilityRole={open ? "header" : undefined}
        >
          {task.name}
        </Text>
        {task.action.availability === "always_on" && (
          <Badge
            text={projectPageCopy.alwaysOn}
            color={BadgeColor.Blue}
            size={BadgeSize.Small}
          />
        )}
      </View>
      <TaskProgress task={task} />
    </View>
  );

  return (
    <View className="gap-y-3">
      {open ? (
        summary
      ) : (
        <Pressable
          onPress={() => router.push(`/actions/${task.action.id}`)}
          accessibilityRole="link"
          accessibilityHint={projectPageCopy.openTaskHint}
          className="flex-row items-center gap-x-2 active:opacity-70"
        >
          <View className="flex-1">{summary}</View>
          <ChevronRight size={20} color="#a1a1aa" />
        </Pressable>
      )}
      {children}
    </View>
  );
}

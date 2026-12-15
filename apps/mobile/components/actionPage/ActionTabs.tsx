import { ActionDto } from "@alliance/shared/client";
import { showActionPageTaskSection } from "@alliance/shared/lib/actionPageTaskPanel";
import useActivities, {
  ActivityList,
  UseActivitiesProps,
} from "@alliance/shared/lib/useActivities";
import { cn } from "@alliance/shared/styles/util";
import {
  ActivityIndicator,
  Keyboard,
  TouchableOpacity,
  View,
} from "react-native";
import { colors } from "../../lib/style/colors";
import ActionPageTaskPanel, {
  ActionPageTaskPanelProps,
} from "../ActionPageTaskPanel";
import AppMarkdownWrapper from "../AppMarkdownWrapper";
import Comments from "../Comments";
import Text, { FontWeight } from "../system/Text";
import UserActivityCard from "../UserActivityCard";

export type ActionTabId = "task" | "activity" | "description" | "comments";

const tabs: { id: ActionTabId; label: string }[] = [
  { id: "task", label: "Task" },
  { id: "activity", label: "Activity" },
  { id: "description", label: "Description" },
  { id: "comments", label: "Comments" },
];

export const initialActionTab = (tab: string | undefined): ActionTabId =>
  tabs.find((t) => t.id === tab)?.id ?? "task";

export const actionActivities = (actionId: number) =>
  ({
    list: ActivityList.Action,
    objectId: actionId,
    comments: true,
  }) satisfies UseActivitiesProps;

function ActivityTabContent({ actionId }: { actionId: number }) {
  const { activities, handleLikeActivity, loading } = useActivities(
    actionActivities(actionId),
  );

  if (loading) {
    return (
      <View className="py-8 items-center">
        <ActivityIndicator size="small" color={colors.green} />
      </View>
    );
  }

  if (activities.length === 0) {
    return (
      <View className="py-8 items-center">
        <Text className="text-zinc-500">No activity yet</Text>
      </View>
    );
  }

  return (
    <View>
      {activities.map((activity) => (
        <View key={activity.id} className="-mx-4 border-b-3 border-zinc-100">
          <UserActivityCard
            activity={activity}
            handleLike={handleLikeActivity}
          />
        </View>
      ))}
    </View>
  );
}

type ActionTabsProps = Omit<ActionPageTaskPanelProps, "action"> & {
  action: ActionDto;
  activeTab: ActionTabId;
  onTabChange: (tab: ActionTabId) => void;
};

/** The Task, Activity, Description and Comments tabs of one action. */
export default function ActionTabs({
  action,
  activeTab,
  onTabChange,
  ...taskPanelHandlers
}: ActionTabsProps) {
  const renderTabContent = () => {
    switch (activeTab) {
      case "task":
        return (
          <View>
            {showActionPageTaskSection(action) ? (
              <View>
                <Text
                  className="mb-4 text-xl text-zinc-900"
                  weight={FontWeight.Semibold}
                  accessibilityRole="header"
                >
                  Task
                </Text>
                <ActionPageTaskPanel action={action} {...taskPanelHandlers} />
              </View>
            ) : (
              <View className="py-8 items-center">
                <Text className="text-zinc-500">
                  This action is still being planned
                </Text>
              </View>
            )}
          </View>
        );

      case "activity":
        return <ActivityTabContent actionId={action.id} />;

      case "description":
        return (
          <View>
            <AppMarkdownWrapper>{action.body}</AppMarkdownWrapper>
          </View>
        );

      case "comments":
        return (
          <Comments
            objectId={action.id}
            type="action"
            showForm={!action.viewer?.staffPreview}
          />
        );

      default:
        throw new Error(`unknown tab: ${activeTab satisfies never}`);
    }
  };

  return (
    <>
      <View className="flex-row border-b border-zinc-200 mb-4 w-full">
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            onPress={() => {
              Keyboard.dismiss();
              onTabChange(tab.id);
            }}
            className={cn(
              "py-2 items-center grow",
              activeTab === tab.id && "border-b-2 border-green",
            )}
            activeOpacity={0.7}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === tab.id }}
          >
            <Text
              className={cn(
                "text-sm",
                activeTab === tab.id ? "text-green" : "text-zinc-500",
              )}
              weight={FontWeight.Medium}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <View className="pb-10">{renderTabContent()}</View>
    </>
  );
}

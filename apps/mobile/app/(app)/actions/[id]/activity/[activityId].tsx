import { actionActivityTransitiveVerb } from "@alliance/common/actionActivity";
import { thrownStatus } from "@alliance/shared/lib/hey-api";
import { useActivity } from "@alliance/shared/lib/useActivities";
import { useLikeActivity } from "@alliance/shared/lib/useFeedLikes";
import { formatTime } from "@alliance/shared/lib/utils";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import Comments from "../../../../../components/Comments";
import EditableContentRenderer from "../../../../../components/EditableContentRenderer";
import LikeFooter from "../../../../../components/LikeFooter";
import OutputRenderer from "../../../../../components/OutputRenderer";
import ProfileImage from "../../../../../components/ProfileImage";
import BackButton from "../../../../../components/system/BackButton";
import Text, {
  FontFamily,
  FontWeight,
} from "../../../../../components/system/Text";
import { colors } from "../../../../../lib/style/colors";
import { useTabBarScrollInsets } from "../../../../../lib/tabBarInset";

export default function ActivityDetailScreen() {
  const { id, activityId } = useLocalSearchParams<{
    id: string;
    activityId: string;
  }>();

  const {
    data: activity,
    isPending,
    fetchStatus,
    error,
    refetch,
  } = useActivity(parseInt(activityId));

  const tabBarScrollInsets = useTabBarScrollInsets();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  }, [refetch]);

  const handleBack = useCallback(() => {
    router.dismissTo(`/actions/${id}`);
  }, [id]);

  const handleUserPress = useCallback(() => {
    if (activity?.user.id) {
      router.push(`/member/${activity.user.id}`);
    }
  }, [activity?.user.id]);

  const likeActivity = useLikeActivity();

  const handleLike = useCallback(async () => {
    if (activity) await likeActivity(activity.id);
  }, [activity, likeActivity]);

  const verb = activity && actionActivityTransitiveVerb[activity.type];

  if (isPending && fetchStatus !== "idle") {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  if (!activity) {
    return (
      <View className="flex-1 bg-white items-center justify-center p-4">
        <Text className="text-red-500 text-center">
          {!error || thrownStatus(error) === 404
            ? "Activity not found"
            : "Failed to load activity"}
        </Text>
        <TouchableOpacity onPress={handleBack} className="mt-4">
          <Text className="text-green">Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardStickyView
      className="flex-1 bg-white"
      offset={{ closed: 0, opened: 90 }}
    >
      <ScrollView
        className="flex-1"
        {...tabBarScrollInsets}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View className="p-4">
          <BackButton
            fallbackRoute={`/actions/${id}`}
            className="mb-4"
            bordered
          />
          <Text
            className="text-2xl mb-4"
            family={FontFamily.Serif}
            weight={FontWeight.Semibold}
          >
            {activity.actionName}
          </Text>
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-x-2 flex-1">
              <TouchableOpacity onPress={handleUserPress} activeOpacity={0.7}>
                <ProfileImage
                  pfp={activity.user.profilePicture}
                  size="medium"
                />
              </TouchableOpacity>
              <View className="flex-1">
                <Text className="text-zinc-900">
                  <Text weight={FontWeight.Medium} onPress={handleUserPress}>
                    {activity.user.displayName}
                  </Text>
                  <Text> {verb} this action</Text>
                </Text>
              </View>
            </View>
          </View>

          {activity.formResponseOutput &&
            Object.keys(activity.formResponseOutput.publicAnswers ?? {})
              .length > 0 && (
              <View className="my-3">
                <OutputRenderer
                  submission={activity.formResponseOutput}
                  submitterId={activity.user.id}
                />
              </View>
            )}

          <View className="flex-row items-center justify-between mb-4">
            <Text className="text-zinc-500 text-sm">
              {formatTime(new Date(activity.createdAt), { addSuffix: true })}
            </Text>
          </View>

          {(!!activity.editableContent?.body ||
            (activity.editableContent?.attachments?.length ?? 0) > 0) && (
            <View className="mb-4">
              <EditableContentRenderer content={activity.editableContent} />
            </View>
          )}

          <View className="mb-6">
            <LikeFooter
              likeTargetType="activity"
              likeTargetId={activity.id}
              liked={activity.likedByMe ?? false}
              likesCount={activity.likesCount}
              likers={activity.likes}
              onLike={handleLike}
              align="right"
            />
          </View>

          <Text className="text-zinc-900 mb-3" weight={FontWeight.Medium}>
            Comments
          </Text>
          <Comments objectId={activity.id} type="activity" />
        </View>
      </ScrollView>
    </KeyboardStickyView>
  );
}

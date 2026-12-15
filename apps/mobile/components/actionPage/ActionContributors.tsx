import { ActionDto, ActionReviewerIcon } from "@alliance/shared/client";
import { nameListSeparator } from "@alliance/shared/lib/nameList";
import { cn } from "@alliance/shared/styles/util";
import { router } from "expo-router";
import { Linking, Pressable, View } from "react-native";
import LinkedInIcon from "../system/LinkedInIcon";
import Text from "../system/Text";

const ReviewerIcon = ({ icon }: { icon: ActionReviewerIcon }) => {
  switch (icon) {
    case "linkedin":
      return (
        <View className="mr-1">
          <LinkedInIcon size={14} />
        </View>
      );
    default:
      icon satisfies never;
      return null;
  }
};

const openReviewerLink = (url: string) => {
  Linking.openURL(url).catch((err) => {
    console.error("Failed to open reviewer link", err);
  });
};

export default function ActionContributors({
  action,
}: {
  action: Pick<ActionDto, "authors" | "reviewers">;
}) {
  if (!action.authors?.length && action.reviewers.length === 0) return null;
  return (
    <View className="mb-6">
      {action.authors && action.authors.length > 0 && (
        <View className="flex-row flex-wrap items-center">
          <Text className="text-zinc-500 text-sm">By </Text>
          {action.authors.map((author, i) => (
            <View key={author.id} className="flex-row items-center">
              <Pressable onPress={() => router.push(`/member/${author.id}`)}>
                <Text className="text-zinc-500 underline text-sm">
                  {author.displayName}
                </Text>
              </Pressable>
              {i < action.authors!.length - 1 && (
                <Text className="text-zinc-500 text-sm">
                  {nameListSeparator(i, action.authors!.length)}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}
      {action.reviewers.length > 0 && (
        <View
          className={cn(
            "flex-row flex-wrap items-center",
            !!action.authors?.length && "mt-1",
          )}
        >
          <Text className="text-zinc-500 text-sm">Reviewed by </Text>
          {action.reviewers.map((reviewer, i) => (
            <View key={i} className="flex-row items-center">
              {reviewer.url ? (
                <Pressable
                  className="flex-row items-center"
                  onPress={() => openReviewerLink(reviewer.url!)}
                >
                  {reviewer.icon && <ReviewerIcon icon={reviewer.icon} />}
                  <Text className="text-zinc-500 underline text-sm">
                    {reviewer.name}
                  </Text>
                </Pressable>
              ) : (
                <>
                  {reviewer.icon && <ReviewerIcon icon={reviewer.icon} />}
                  <Text className="text-zinc-500 text-sm">{reviewer.name}</Text>
                </>
              )}
              {i < action.reviewers.length - 1 && (
                <Text className="text-zinc-500 text-sm">
                  {nameListSeparator(i, action.reviewers.length)}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

import {
  type FormResponseOutputDto,
  type UserDto,
} from "@alliance/shared/client";
import { formatTime } from "@alliance/shared/lib/utils";
import { cn } from "@alliance/shared/styles/util";
import { useOutputItems } from "@alliance/shared/useOutputItems";
import { View, type ViewProps } from "react-native";
import OutputRenderer from "../OutputRenderer";
import ProfileImage from "../ProfileImage";
import Text, { FontWeight } from "../system/Text";

/** The member's completion as Activity posts it; nothing when it posts nothing. */
export default function TaskAnswersCard({
  submission,
  user,
  completedAt,
  className,
  ...props
}: ViewProps & {
  /** What Activity posts, as `postedSubmission` builds it. */
  submission: FormResponseOutputDto | null;
  user: Omit<UserDto, "email"> | undefined;
  completedAt?: string;
}) {
  const source = { submission, submitterId: user?.id };
  const outputItems = useOutputItems(source);
  if (outputItems.length === 0) return null;

  return (
    <View
      className={cn("rounded-md bg-white p-6 gap-y-4", className)}
      {...props}
    >
      {user ? (
        <View className="flex-row items-center gap-x-3">
          <ProfileImage pfp={user.profilePicture} size="medium" />
          <View className="flex-1">
            <Text
              className="text-base text-zinc-900"
              weight={FontWeight.Semibold}
            >
              {user.name}
            </Text>
            {completedAt ? (
              <Text className="text-xs text-zinc-500">
                {formatTime(new Date(completedAt), { addSuffix: true })}
              </Text>
            ) : null}
          </View>
        </View>
      ) : null}
      <OutputRenderer {...source} />
    </View>
  );
}

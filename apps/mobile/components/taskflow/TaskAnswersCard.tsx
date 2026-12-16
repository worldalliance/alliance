import { type UserDto } from "@alliance/shared/client";
import { formatTime } from "@alliance/shared/lib/utils";
import { cn } from "@alliance/shared/styles/util";
import {
  useOutputItems,
  type OutputSource,
} from "@alliance/shared/useOutputItems";
import { View, type ViewProps } from "react-native";
import OutputRenderer from "../OutputRenderer";
import ProfileImage from "../ProfileImage";
import Text, { FontWeight } from "../system/Text";

/** The member's answers through the form's output view, as Activity draws them; nothing when it shows nothing. */
export default function TaskAnswersCard({
  output,
  user,
  completedAt,
  className,
  ...props
}: ViewProps & {
  output: OutputSource;
  user: Omit<UserDto, "email"> | undefined;
  completedAt?: string;
}) {
  const outputItems = useOutputItems(output);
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
      <OutputRenderer {...output} />
    </View>
  );
}

import type { RadioField } from "@alliance/common/forms/form-schema";
import { useActionCardOutput } from "@alliance/shared/forms/useActionCards";
import {
  coverImageUrl,
  useUpdateCardContent,
  type UpdateCardData,
} from "@alliance/shared/lib/actionUpdateCard";
import { router } from "expo-router";
import { ClipboardList, Layers } from "lucide-react-native";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { getApiUrl } from "../../lib/config";
import { colors } from "../../lib/style/colors";
import Text, { FontWeight } from "../system/Text";
import { RenderLabel } from "./fieldParts";

/** The project a member picked, as an output view shows it: a link to its page. */
export function ActionCardOutput({
  field,
  value,
  hideLabel,
}: {
  field: RadioField;
  value: unknown;
  hideLabel?: boolean;
}) {
  const update = useActionCardOutput(field, value);
  if (!update) return null;
  return (
    <View className="gap-2">
      <RenderLabel field={field} isOutputView hideLabel={hideLabel} />
      <OutputCard update={update} />
    </View>
  );
}

function OutputCard({ update }: { update: UpdateCardData }) {
  const { tiles, markFailed } = useUpdateCardContent(update);
  const cover = tiles[0];
  const src = cover && coverImageUrl({ cover, apiUrl: getApiUrl() });
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(`/actions/${update.actionId}`)}
      className="flex-row overflow-hidden rounded-md border border-zinc-200 bg-white active:bg-zinc-50"
    >
      <View className="min-h-28 w-28 items-center justify-center bg-zinc-100">
        {src ? (
          <Image
            source={{ uri: src }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
            onError={() => markFailed(cover.src)}
            accessible={false}
          />
        ) : (
          <ClipboardList
            size={32}
            color={colors.text.light}
            accessible={false}
          />
        )}
      </View>
      <View className="min-w-0 flex-1 justify-center gap-1.5 p-3">
        <View className="flex-row items-center gap-1.5">
          <Layers size={14} color={colors.text.light} accessible={false} />
          <Text
            className="flex-1 text-sm text-zinc-500"
            weight={FontWeight.Medium}
            numberOfLines={1}
          >
            {update.actionName}
          </Text>
        </View>
        <Text className="text-base text-zinc-900" weight={FontWeight.Semibold}>
          {update.title}
        </Text>
      </View>
    </Pressable>
  );
}

import type { ActionUpdateDto } from "@alliance/shared/client";
import {
  coverImageUrl,
  CoverKind,
  PLAY_MARKER_VIEW_BOX,
  useUpdateCardContent,
  type UpdateCover,
} from "@alliance/shared/lib/actionUpdateCard";
import { formatTime } from "@alliance/shared/lib/utils";
import { cn } from "@alliance/shared/styles/util";
import { router } from "expo-router";
import { ArrowRight, ClipboardList, Layers, Play } from "lucide-react-native";
import { memo, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { getApiUrl } from "../lib/config";
import { colors } from "../lib/style/colors";
import ProfileImage from "./ProfileImage";
import Text, { FontWeight } from "./system/Text";

// The web card hides the pile at 20rem. The web root font is 15px, so that is 300px.
const FACEPILE_MIN_WIDTH = 300;

function showFacepile(cardWidth: number): boolean {
  return cardWidth > FACEPILE_MIN_WIDTH;
}

const HomeUpdateCard = memo(function HomeUpdateCard({
  update,
  isNew,
  onOpen,
}: {
  update: ActionUpdateDto;
  isNew: boolean;
  onOpen: (updateId: number) => void;
}) {
  const { tiles, hiddenCount, excerpt, participated, markFailed } =
    useUpdateCardContent(update);
  const [cardWidth, setCardWidth] = useState(0);
  const pictures = showFacepile(cardWidth)
    ? (update.participantPictures ?? [])
    : [];

  return (
    <Pressable
      onPress={() => {
        onOpen(update.id);
        router.push(`/actions/${update.actionId}`);
      }}
      onLayout={(event) => setCardWidth(event.nativeEvent.layout.width)}
      accessibilityRole="link"
      className="flex-1 overflow-hidden rounded-md border border-zinc-200 bg-white active:border-zinc-300 active:bg-zinc-50"
    >
      <View
        className={cn(
          "w-full gap-0.5 overflow-hidden bg-zinc-100",
          tiles.length > 1 && "flex-row",
        )}
        style={{ aspectRatio: 3 / 2 }}
      >
        {tiles.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <ClipboardList
              size={40}
              color={colors.text.light}
              accessible={false}
            />
          </View>
        ) : tiles.length >= 3 ? (
          <>
            <MosaicTile
              cover={tiles[0]}
              onError={markFailed}
              large
              className="flex-[2]"
            />
            <View className="flex-1 gap-0.5">
              {tiles.slice(1).map((cover, position) => (
                <MosaicTile
                  key={cover.src}
                  cover={cover}
                  onError={markFailed}
                  hiddenCount={position === 1 ? hiddenCount : 0}
                  className="flex-1"
                />
              ))}
            </View>
          </>
        ) : (
          tiles.map((cover) => (
            <MosaicTile
              key={cover.src}
              cover={cover}
              onError={markFailed}
              large={tiles.length === 1}
              className="flex-1"
            />
          ))
        )}
        <View className="absolute left-2.5 right-2.5 top-2.5 flex-row items-start justify-between gap-2">
          <View className="rounded bg-white/90 px-2 py-0.5 shadow-xs">
            <Text
              className="text-sm text-zinc-700"
              weight={FontWeight.Semibold}
            >
              {formatTime(new Date(update.date), { addSuffix: true })}
            </Text>
          </View>
          {isNew && (
            <View className="rounded bg-green px-2 py-0.5">
              <Text className="text-sm text-white" weight={FontWeight.Semibold}>
                New
              </Text>
            </View>
          )}
        </View>
      </View>
      <View className="flex-1 gap-2 p-4">
        <View className="flex-row items-center gap-1.5">
          <Layers size={16} color={colors.text.tertiary} accessible={false} />
          <Text
            className="flex-1 text-sm text-zinc-500"
            weight={FontWeight.Medium}
            numberOfLines={1}
          >
            {update.actionName}
          </Text>
        </View>
        <Text
          className="text-lg leading-snug text-zinc-900"
          weight={FontWeight.Semibold}
          numberOfLines={2}
        >
          {update.title}
        </Text>
        {excerpt && (
          <Text className="text-zinc-600" numberOfLines={3}>
            {excerpt}
          </Text>
        )}
        <View className="mt-auto flex-row items-center gap-2 pt-3">
          {participated && (
            <View className="flex-1 flex-row items-center gap-1.5">
              {pictures.length > 0 && (
                <View
                  className="flex-row items-center"
                  importantForAccessibility="no-hide-descendants"
                  accessibilityElementsHidden
                >
                  {pictures.map((picture, position) => (
                    <View
                      key={picture}
                      className={cn(
                        "rounded border-2 border-white",
                        position > 0 && "-ml-2",
                      )}
                    >
                      <ProfileImage pfp={picture} size="small" />
                    </View>
                  ))}
                </View>
              )}
              <Text className="flex-1 text-sm text-zinc-500" numberOfLines={1}>
                {participated}
              </Text>
            </View>
          )}
          <View className="ml-auto">
            <ArrowRight
              size={16}
              color={colors.text.primary}
              accessible={false}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
});

function MosaicTile({
  cover,
  onError,
  hiddenCount = 0,
  large = false,
  className,
}: {
  cover: UpdateCover;
  onError: (src: string) => void;
  hiddenCount?: number;
  large?: boolean;
  className?: string;
}) {
  const uri = coverImageUrl({ cover, apiUrl: getApiUrl() });
  return (
    <View className={cn("overflow-hidden", className)}>
      {uri === null ? (
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={cover.alt}
          className="absolute inset-0 bg-zinc-800"
        />
      ) : (
        <Image
          source={{ uri }}
          onError={() => onError(cover.src)}
          accessibilityLabel={cover.alt}
          accessibilityIgnoresInvertColors
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        />
      )}
      {cover.kind === CoverKind.Video && hiddenCount === 0 && (
        <View
          className="absolute inset-0 items-center justify-center"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <View className="opacity-50">
            <Play
              size={large ? 64 : 40}
              viewBox={PLAY_MARKER_VIEW_BOX}
              color={colors.text.disabled}
              fill={colors.text.disabled}
              accessible={false}
            />
          </View>
        </View>
      )}
      {hiddenCount > 0 && (
        <View
          className="absolute inset-0 items-center justify-center bg-black/50"
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          <Text className="text-lg text-white" weight={FontWeight.Bold}>
            +{hiddenCount}
          </Text>
        </View>
      )}
    </View>
  );
}

export default HomeUpdateCard;

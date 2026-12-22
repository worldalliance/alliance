import { CoverKind, type UpdateCover } from "@alliance/common/update-covers";
import { CONTRIBUTION_LABEL } from "@alliance/shared/forms/useActionCards";
import {
  coverImageUrl,
  PLAY_MARKER_VIEW_BOX,
  type UpdateCardData,
  useUpdateCardContent,
} from "@alliance/shared/lib/actionUpdateCard";
import { formatTime } from "@alliance/shared/lib/utils";
import { cn } from "@alliance/shared/styles/util";
import { router } from "expo-router";
import { ArrowRight, ClipboardList, Layers, Play } from "lucide-react-native";
import { memo, type ReactNode, useState } from "react";
import {
  Image,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { getApiUrl } from "../lib/config";
import { colors } from "../lib/style/colors";
import ProfileImage from "./ProfileImage";
import Card, { CardStyle } from "./system/Card";
import Text, { FontWeight } from "./system/Text";

// The web card hides the pile at 20rem. The web root font is 15px, so that is 300px.
const FACEPILE_MIN_WIDTH = 300;

function showFacepile(cardWidth: number): boolean {
  return cardWidth > FACEPILE_MIN_WIDTH;
}

/**
 * A project update's card. With `onOpen` it opens the update's action, as on
 * the home page; without, it is static, for choosing between cards.
 */
const HomeUpdateCard = memo(function HomeUpdateCard({
  update,
  isNew = false,
  onOpen,
  selected = false,
  contribution = null,
  compact = false,
  footerAction,
}: {
  update: UpdateCardData;
  isNew?: boolean;
  onOpen?: (updateId: number) => void;
  selected?: boolean;
  /** What the viewing member did on the project. */
  contribution?: string | null;
  /** A shorter picture, and the contribution in place of the excerpt, for several cards side by side. */
  compact?: boolean;
  /** Sits below the participants line, full width. */
  footerAction?: ReactNode;
}) {
  const { tiles, hiddenCount, excerpt, participated, markFailed } =
    useUpdateCardContent(update);
  const [cardWidth, setCardWidth] = useState(0);
  const pictures =
    compact || showFacepile(cardWidth)
      ? (update.participantPictures ?? [])
      : [];
  const frame =
    "flex-1 overflow-hidden rounded-md border border-zinc-200 bg-white";
  const onLayout = (event: LayoutChangeEvent) =>
    setCardWidth(event.nativeEvent.layout.width);

  const body = (
    <>
      <View
        className={cn(
          "w-full gap-0.5 overflow-hidden bg-zinc-100",
          tiles.length > 1 && "flex-row",
        )}
        style={{ aspectRatio: compact ? 2 : 3 / 2 }}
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
          {update.date && (
            <View className="rounded bg-white/90 px-2 py-0.5 shadow-xs">
              <Text
                className="text-sm text-zinc-700"
                weight={FontWeight.Semibold}
              >
                {formatTime(new Date(update.date), { addSuffix: true })}
              </Text>
            </View>
          )}
          {isNew && (
            <View className="rounded bg-green px-2 py-0.5">
              <Text className="text-sm text-white" weight={FontWeight.Semibold}>
                New
              </Text>
            </View>
          )}
        </View>
      </View>
      <View className={cn("flex-1 p-4", compact ? "gap-1.5" : "gap-2")}>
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
          className={cn(
            "leading-snug text-zinc-900",
            compact ? "text-base" : "text-lg",
          )}
          weight={FontWeight.Semibold}
          numberOfLines={2}
        >
          {update.title}
        </Text>
        {excerpt &&
          !(compact && contribution) &&
          (compact ? (
            <FillingExcerpt text={excerpt} />
          ) : (
            <Text className="text-zinc-600" numberOfLines={3}>
              {excerpt}
            </Text>
          ))}
        {contribution && (
          <Card cardStyle={CardStyle.Grey} className="mt-1 gap-0.5 p-3">
            <Text className="text-sm text-zinc-500" weight={FontWeight.Medium}>
              {CONTRIBUTION_LABEL}
            </Text>
            <Text className="text-zinc-900" numberOfLines={3}>
              {contribution}
            </Text>
          </Card>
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
                        position > 0 && "-ml-4",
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
          {onOpen && (
            <View className="ml-auto">
              <ArrowRight
                size={16}
                color={colors.text.primary}
                accessible={false}
              />
            </View>
          )}
        </View>
        {footerAction && <View className="mt-3">{footerAction}</View>}
      </View>
    </>
  );

  if (!onOpen) {
    return (
      <View onLayout={onLayout} className={frame}>
        {body}
        {selected && (
          // Drawn over the content at an even width, so the picture can't
          // cover part of it.
          <View
            pointerEvents="none"
            className="absolute inset-0 rounded-md border-2 border-green"
          />
        )}
      </View>
    );
  }
  return (
    <Pressable
      onPress={() => {
        onOpen(update.id);
        router.push(`/actions/${update.actionId}`);
      }}
      onLayout={onLayout}
      accessibilityRole="link"
      className={cn(frame, "active:border-zinc-300 active:bg-zinc-50")}
    >
      {body}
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

const EXCERPT_LINE = 20;
const EXCERPT_MIN_LINES = 5;

/**
 * The description, filling whatever height the card's tallest neighbour leaves
 * it, at least five lines, ending in an ellipsis only where that space runs out.
 */
function FillingExcerpt({ text }: { text: string }) {
  const [lines, setLines] = useState(EXCERPT_MIN_LINES);
  return (
    <View
      className="flex-1"
      style={{ minHeight: EXCERPT_MIN_LINES * EXCERPT_LINE }}
      onLayout={({ nativeEvent }) =>
        setLines(
          Math.max(1, Math.floor(nativeEvent.layout.height / EXCERPT_LINE)),
        )
      }
    >
      <Text
        className="absolute inset-x-0 top-0 text-sm text-zinc-600"
        style={{ lineHeight: EXCERPT_LINE }}
        numberOfLines={lines}
      >
        {text}
      </Text>
    </View>
  );
}

export default HomeUpdateCard;

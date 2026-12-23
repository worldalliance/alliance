import type { ShareCard } from "@alliance/common/forms/share-card";
import { FlowButtonKind } from "@alliance/shared/forms/flowStyle";
import {
  PreviewStatus,
  SHARE_CARD_FAILED,
  SHARE_CARD_LOADING,
  SHARE_FAILED,
  SHARE_HINT,
  SHARE_HINT_COPIED,
  type ShareCardPreview,
  useShareCard,
} from "@alliance/shared/forms/useShareCard";
import { cn } from "@alliance/shared/styles/util";
import * as Clipboard from "expo-clipboard";
import { Check, Link } from "lucide-react-native";
import { useState } from "react";
import { AccessibilityInfo, Image, View } from "react-native";
import LoadFailed from "../LoadFailed";
import Text from "../system/Text";
import FlowButton from "./FlowButton";

function PreviewSlide({
  preview,
  color,
}: {
  preview: ShareCardPreview;
  color: string;
}) {
  switch (preview.status) {
    case PreviewStatus.Loading:
      return (
        <View
          className="aspect-square w-full items-center justify-center rounded-lg"
          style={{ backgroundColor: color }}
        >
          <Text className="text-white">{SHARE_CARD_LOADING}</Text>
        </View>
      );
    case PreviewStatus.Ready:
      return (
        <Image
          source={{ uri: preview.image }}
          accessibilityLabel="Your card"
          className="aspect-square w-full rounded-lg"
        />
      );
    case PreviewStatus.Failed:
      return (
        <View className="aspect-square w-full items-center justify-center rounded-lg border border-zinc-200 p-4">
          <LoadFailed
            message={SHARE_CARD_FAILED}
            onRetry={preview.retry}
            retrying={preview.retrying}
          />
        </View>
      );
    default:
      throw new Error(`unknown preview status: ${preview satisfies never}`);
  }
}

const MAX_CARD = 448;

/**
 * The member's card, sized to the space its parent gives it, with the link to
 * copy and what to do with it beneath, so both stay on screen.
 */
export default function ShareCardPanel({
  formId,
  card,
  className,
}: {
  formId: number;
  card: ShareCard;
  className?: string;
}) {
  const state = useShareCard({ formId, card });
  const [copied, setCopied] = useState<boolean>();
  const [size, setSize] = useState<number>();
  const share = () =>
    state
      .share()
      .then((shared) => Clipboard.setStringAsync(shared.url))
      .then(
        () => {
          AccessibilityInfo.announceForAccessibility(SHARE_HINT_COPIED);
          setCopied(true);
        },
        () => setCopied(false),
      );

  return (
    <View className={cn("gap-3", className)} accessibilityLabel="Your card">
      <View
        className="min-h-32 flex-1 items-center justify-center"
        onLayout={({ nativeEvent: { layout } }) =>
          setSize(Math.min(layout.width, layout.height, MAX_CARD))
        }
      >
        <View style={{ width: size ?? 0 }}>
          <PreviewSlide
            preview={state.preview}
            color={state.background.color}
          />
        </View>
      </View>
      {/* The longer hint holds the space, so the card keeps its size once copied. */}
      <View>
        <Text
          className="text-center text-sm opacity-0"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {SHARE_HINT}
        </Text>
        <Text className="absolute inset-x-0 top-0 text-center text-sm text-zinc-600">
          {copied ? SHARE_HINT_COPIED : SHARE_HINT}
        </Text>
      </View>
      <FlowButton
        kind={FlowButtonKind.Primary}
        title={copied ? "Copied!" : "Copy link"}
        iconLeft={copied ? Check : Link}
        loading={state.sharing}
        onPress={() => void share()}
      />
      {copied === false && (
        <Text
          className="text-center text-sm text-zinc-900"
          accessibilityLiveRegion="polite"
        >
          {SHARE_FAILED}
        </Text>
      )}
    </View>
  );
}

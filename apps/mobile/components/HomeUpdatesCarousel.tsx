import { useHoldsDrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { failedToLoad } from "@alliance/shared/lib/failedToLoad";
import { useHomeActionUpdates } from "@alliance/shared/lib/useActionUpdates";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import HomeUpdateCard from "./HomeUpdateCard";
import LoadFailed from "./LoadFailed";
import PeekCarousel from "./system/PeekCarousel";
import Text, { FontWeight } from "./system/Text";

const CARD_INSET = 16;

export default function HomeUpdatesCarousel() {
  const { query, isNew, markOpened } = useHomeActionUpdates();
  const updates = query.data ?? [];
  const failed = failedToLoad(query);
  useHoldsDrawnCopy(query.data === undefined && !failed);
  const [selected, setSelected] = useState(0);
  const index = Math.min(selected, Math.max(0, updates.length - 1));

  return (
    <View className="py-4 gap-3 bg-white">
      <View className="flex-row items-center justify-between px-4">
        <Text
          className="text-zinc-500"
          weight={FontWeight.Semibold}
          accessibilityRole="header"
        >
          Project updates
        </Text>
        <Pressable
          onPress={() => router.push("/action-updates")}
          accessibilityRole="link"
          className="min-h-11 justify-center px-1"
        >
          <Text className="text-green" weight={FontWeight.Medium}>
            See all
          </Text>
        </Pressable>
      </View>

      {failed ? (
        <LoadFailed
          message="Couldn't load updates."
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
        query.isPending && (
          <Text className="px-4 text-sm text-zinc-400">Loading updates…</Text>
        )
      )}
      {query.isSuccess && updates.length === 0 && (
        <Text className="px-4 text-sm text-zinc-400">
          No recent updates yet.
        </Text>
      )}

      {updates.length > 0 && (
        <PeekCarousel
          count={updates.length}
          index={index}
          onIndexChange={setSelected}
          inset={CARD_INSET}
          slideKey={(position) => String(updates[position].id)}
          slideLabel={(position) =>
            `Update ${position + 1} of ${updates.length}`
          }
          dotLabel={(position) =>
            `Show update ${position + 1} of ${updates.length}`
          }
          renderSlide={(position) => (
            <HomeUpdateCard
              update={updates[position]}
              isNew={isNew(updates[position].id)}
              onOpen={markOpened}
            />
          )}
        />
      )}
    </View>
  );
}

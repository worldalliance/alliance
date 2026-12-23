import { koraIntroSeenKey } from "@alliance/shared/lib/koraIntro";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";

/**
 * Whether the Kora review of `actionId` opens without its intro, as far as the
 * app knows: null while reading, and for no action or no member. `markSeen`
 * records it once the review page says the member has seen the intro.
 */
export function useKoraIntroSeen({
  actionId,
  userId,
}: {
  actionId: number | null;
  userId: number | undefined;
}): {
  seen: boolean | null;
  markSeen: () => void;
} {
  const key =
    actionId === null || userId === undefined
      ? null
      : koraIntroSeenKey.member({ userId, actionId });
  const [seen, setSeen] = useState<{ key: string; seen: boolean } | null>(null);
  useEffect(() => {
    if (key === null) return;
    let live = true;
    AsyncStorage.getItem(key)
      .then((value) => value !== null)
      .catch((error: unknown) => {
        console.error("Failed to read whether a Kora intro was seen", error);
        // Draws the review's spinner, right whichever page it opens on.
        return true;
      })
      .then((value) => {
        if (live) setSeen({ key, seen: value });
      });
    return () => {
      live = false;
    };
  }, [key]);
  const markSeen = useCallback(() => {
    if (key === null) return;
    setSeen({ key, seen: true });
    AsyncStorage.setItem(key, "true").catch((error: unknown) =>
      console.error("Failed to record that a Kora intro was seen", error),
    );
  }, [key]);
  return { seen: seen?.key === key ? seen.seen : null, markSeen };
}

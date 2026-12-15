import { koraIntroSeenKey } from "@alliance/shared/lib/koraIntro";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";

/**
 * Whether the app has shown the Kora review of `actionId` before, so its
 * WebView has seen the intro: null while reading, and for no action.
 * `markSeen` records it once the review page has loaded.
 */
export function useKoraIntroSeen(actionId: number | null): {
  seen: boolean | null;
  markSeen: () => void;
} {
  const userId = useAuth().user?.id;
  const key =
    actionId === null || userId === undefined
      ? null
      : koraIntroSeenKey.member({ userId, actionId });
  const [seen, setSeen] = useState<{ key: string; seen: boolean } | null>(null);
  useEffect(() => {
    if (key === null) return;
    let live = true;
    void AsyncStorage.getItem(key).then((value) => {
      if (live) setSeen({ key, seen: value !== null });
    });
    return () => {
      live = false;
    };
  }, [key]);
  const markSeen = useCallback(() => {
    if (key === null) return;
    setSeen({ key, seen: true });
    void AsyncStorage.setItem(key, "true");
  }, [key]);
  return { seen: seen?.key === key ? seen.seen : null, markSeen };
}

import {
  koraNextTask,
  koraOpenTask,
  KoraWebViewMessage,
  type KoraBelowReady,
} from "@alliance/common/kora";
import { useInvalidateActions } from "@alliance/shared/lib/actionsListPage";
import { SWIPE_HINT_KEY } from "@alliance/shared/lib/useOnceHint";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";

const messageSchema = z.enum(KoraWebViewMessage);

/** The page the finished review's card leads to, for the app to draw beneath it: a task's, or with no `taskId` the tasks page. */
export type KoraReviewBelow = { message: string; taskId: number | null };

const swipeHintSeen = () =>
  AsyncStorage.getItem(SWIPE_HINT_KEY)
    .then((value) => value !== null)
    .catch((error: unknown) => {
      console.error("Failed to read whether the swipe hint was seen", error);
      return true;
    });

const recordSwipeHint = () =>
  void AsyncStorage.setItem(SWIPE_HINT_KEY, "1").catch((error: unknown) =>
    console.error("Failed to record that the swipe hint was seen", error),
  );

/** Acts on what the review page in the WebView posts to the app. */
export function useKoraReviewMessages(handlers: {
  /** Whether the page shows its own close button. */
  onPageReady: (ready: boolean) => void;
  onClosed: () => void;
  onCloseHandled: () => void;
  onIntroSeen: () => void;
  onOpenTask: (actionId: number) => void;
  onGoHome: () => void;
  /** Answers the page once what it asked for has drawn, each time it asks. */
  onBelowReady: (answer: KoraBelowReady) => void;
}) {
  const [below, setBelow] = useState<KoraReviewBelow | null>(null);
  const [drawn, setDrawn] = useState<string | null>(null);
  const onBelowReady = useRef(handlers.onBelowReady);
  onBelowReady.current = handlers.onBelowReady;
  useEffect(() => {
    if (below === null || drawn !== below.message) return;
    let live = true;
    void swipeHintSeen().then((seen) => {
      if (live) onBelowReady.current({ message: drawn, swipeHintSeen: seen });
    });
    return () => {
      live = false;
    };
  }, [below, drawn]);
  const invalidateActions = useInvalidateActions();
  const drawBelow = (next: KoraReviewBelow) => {
    // A page that reloads asks again for what is already drawn.
    if (below?.message !== next.message) setDrawn(null);
    setBelow(next);
    // The app's own list may be from before the task was assigned.
    invalidateActions();
  };
  const onMessage = (data: string) => {
    const openTask = koraOpenTask.schema.safeParse(data);
    if (openTask.success) return handlers.onOpenTask(openTask.data);
    const nextTask = koraNextTask.schema.safeParse(data);
    if (nextTask.success) {
      return drawBelow({ message: data, taskId: nextTask.data });
    }
    const { success, data: message } = messageSchema.safeParse(data);
    if (!success) return;
    switch (message) {
      case KoraWebViewMessage.Ready:
        return handlers.onPageReady(true);
      case KoraWebViewMessage.Gone:
        return handlers.onPageReady(false);
      case KoraWebViewMessage.Close:
        return handlers.onClosed();
      case KoraWebViewMessage.CloseHandled:
        return handlers.onCloseHandled();
      case KoraWebViewMessage.IntroSeen:
        return handlers.onIntroSeen();
      case KoraWebViewMessage.NextHome:
        return drawBelow({ message, taskId: null });
      case KoraWebViewMessage.GoHome:
        return handlers.onGoHome();
      case KoraWebViewMessage.HintShown:
        return recordSwipeHint();
      default:
        message satisfies never;
    }
  };
  return {
    below,
    /** Call once the page `below` names has drawn. */
    onBelowDrawn: (message: string) => setDrawn(message),
    onMessage,
  };
}

import {
  koraNextTask,
  koraOpenTask,
  KoraWebViewMessage,
} from "@alliance/common/kora";
import { useInvalidateActions } from "@alliance/shared/lib/actionsListPage";
import { useState } from "react";
import { z } from "zod";

const messageSchema = z.enum(KoraWebViewMessage);

/** The page the finished review's card leads to, for the app to draw beneath it: a task's, or with no `taskId` the tasks page. */
export type KoraReviewBelow = { message: string; taskId: number | null };

/** Acts on what the review page in the WebView posts to the app. */
export function useKoraReviewMessages(handlers: {
  /** Whether the page shows its own close button. */
  onPageReady: (ready: boolean) => void;
  onClosed: () => void;
  onCloseHandled: () => void;
  onIntroSeen: () => void;
  onOpenTask: (actionId: number) => void;
  onGoHome: () => void;
}) {
  const [below, setBelow] = useState<KoraReviewBelow | null>(null);
  const invalidateActions = useInvalidateActions();
  const drawBelow = (next: KoraReviewBelow) => {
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
      default:
        message satisfies never;
    }
  };
  return { below, onMessage };
}

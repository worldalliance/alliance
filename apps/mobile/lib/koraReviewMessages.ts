import { KoraWebViewMessage } from "@alliance/common/kora";
import { z } from "zod";

const messageSchema = z.enum(KoraWebViewMessage);

/** Acts on what the review page in the WebView posts to the app. */
export const koraReviewMessages =
  (handlers: {
    /** Whether the page shows its own close button. */
    onPageReady: (ready: boolean) => void;
    onClosed: () => void;
    onCloseHandled: () => void;
    onIntroSeen: () => void;
    /** Whether the page shows its completion screen. */
    onOver: (over: boolean) => void;
    onInvite: () => void;
    onOpenTaskPage: () => void;
  }) =>
  (data: string): void => {
    const { success, data: message } = messageSchema.safeParse(data);
    if (!success) return;
    switch (message) {
      case KoraWebViewMessage.Ready:
        return handlers.onPageReady(true);
      case KoraWebViewMessage.Gone:
        // A page that reloads or is redirected can't say its completion screen went.
        handlers.onOver(false);
        return handlers.onPageReady(false);
      case KoraWebViewMessage.Close:
        return handlers.onClosed();
      case KoraWebViewMessage.CloseHandled:
        return handlers.onCloseHandled();
      case KoraWebViewMessage.IntroSeen:
        return handlers.onIntroSeen();
      case KoraWebViewMessage.Over:
        return handlers.onOver(true);
      case KoraWebViewMessage.NotOver:
        return handlers.onOver(false);
      case KoraWebViewMessage.Invite:
        return handlers.onInvite();
      case KoraWebViewMessage.TaskPage:
        return handlers.onOpenTaskPage();
      default:
        message satisfies never;
    }
  };

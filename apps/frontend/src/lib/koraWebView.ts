import { KoraWebViewMessage } from "@alliance/common/kora";
import { useEffect, useSyncExternalStore } from "react";

declare global {
  interface Window {
    /** Set by the mobile app's WebView. */
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}

// The mobile app's development web build shows the page in a frame instead.
const inDevFrame = () => import.meta.env.DEV && window.parent !== window;

const post = (message: KoraWebViewMessage) => {
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(message);
  else window.parent.postMessage(message, "*");
};

const noSubscription = () => () => {};

/**
 * Null outside the mobile app's WebView; inside it, closes the WebView.
 * `shown` is whether the page shows its own close button.
 */
export function useKoraWebViewClose(shown: boolean): (() => void) | null {
  const inApp = useSyncExternalStore(
    noSubscription,
    () => window.ReactNativeWebView !== undefined || inDevFrame(),
    () => false,
  );
  useEffect(() => {
    if (!inApp || !shown) return;
    post(KoraWebViewMessage.Ready);
    return () => post(KoraWebViewMessage.Gone);
  }, [inApp, shown]);
  return inApp ? () => post(KoraWebViewMessage.Close) : null;
}

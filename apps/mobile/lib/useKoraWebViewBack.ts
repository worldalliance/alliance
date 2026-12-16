import { KORA_CLOSE_SAVE_TIMEOUT_MS } from "@alliance/common/kora";
import { useEffect, useRef, type RefObject } from "react";
import type { KoraWebViewHandle } from "../components/KoraWebView";

/**
 * Android back for the Kora review. A page showing its own close button saves
 * pending answers before it closes, so back asks it to. A page served before it
 * listened for the request, or a stuck one, never answers, so the app closes
 * anyway a second after the page's own save timeout, unless the page says it
 * took the request (`pageHandled`) and so handles it itself. Call
 * `pageClosed` when the page says it closed.
 */
export function useKoraWebViewBack({
  pageReady,
  webView,
  onClose,
}: {
  pageReady: boolean;
  webView: RefObject<Pick<KoraWebViewHandle, "requestClose"> | null>;
  onClose: () => void;
}) {
  const fallback = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(fallback.current), []);
  return {
    back: () => {
      if (!pageReady || !webView.current) return onClose();
      webView.current.requestClose();
      fallback.current ??= setTimeout(
        onClose,
        KORA_CLOSE_SAVE_TIMEOUT_MS + 1000,
      );
    },
    pageHandled: () => {
      clearTimeout(fallback.current);
      fallback.current = undefined;
    },
    pageClosed: () => {
      clearTimeout(fallback.current);
      onClose();
    },
  };
}

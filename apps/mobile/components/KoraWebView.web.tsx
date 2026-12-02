import { useEffect, useRef } from "react";
import type { KoraWebViewProps } from "./KoraWebView";

/**
 * The development web build's stand-in: `react-native-webview` has no web
 * version. The frame is cross-origin, so it neither steers the page's links nor
 * gives a handle.
 */
export function KoraWebView({ uri, onMessage }: KoraWebViewProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source === frame.current?.contentWindow) {
        onMessage(String(event.data));
      }
    };
    window.addEventListener("message", listen);
    return () => window.removeEventListener("message", listen);
  }, [onMessage]);
  return (
    <iframe
      ref={frame}
      src={uri}
      title="Review"
      style={{ flex: 1, border: 0 }}
    />
  );
}

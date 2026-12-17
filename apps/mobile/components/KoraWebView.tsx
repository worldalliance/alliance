import {
  KORA_BELOW_READY_EVENT,
  KORA_CLOSE_REQUEST_EVENT,
  type KoraBelowReady,
} from "@alliance/common/kora";
import { useImperativeHandle, useRef, type Ref } from "react";
import { Linking } from "react-native";
import { WebView } from "react-native-webview";

export type KoraWebViewHandle = {
  /** Asks a listening page to save and close; the page's messages say what it did. */
  requestClose: () => void;
  /** Tells the page the app has drawn beneath it what it named. */
  tellBelowReady: (answer: KoraBelowReady) => void;
};

export type KoraWebViewProps = {
  uri: string;
  onMessage: (message: string) => void;
  /** Whether the WebView loads `url` itself; any other page opens in the phone's browser. */
  keepsUrl: (url: string) => boolean;
  ref?: Ref<KoraWebViewHandle>;
};

export function KoraWebView({
  uri,
  onMessage,
  keepsUrl,
  ref,
}: KoraWebViewProps) {
  const webView = useRef<WebView>(null);
  useImperativeHandle(ref, () => ({
    requestClose: () =>
      webView.current?.injectJavaScript(
        `window.dispatchEvent(new Event(${JSON.stringify(KORA_CLOSE_REQUEST_EVENT)}));true;`,
      ),
    tellBelowReady: (answer) =>
      webView.current?.injectJavaScript(
        `window.dispatchEvent(new CustomEvent(${JSON.stringify(KORA_BELOW_READY_EVENT)},{detail:${JSON.stringify(answer)}}));true;`,
      ),
  }));
  return (
    <WebView
      ref={webView}
      source={{ uri }}
      // Clear, so a finished review can sweep itself away over what the app draws beneath.
      style={{ flex: 1, backgroundColor: "transparent" }}
      bounces={false}
      allowsFullscreenVideo
      onShouldStartLoadWithRequest={(request) => {
        if (request.isTopFrame === false || keepsUrl(request.url)) return true;
        Linking.openURL(request.url).catch((error: unknown) => {
          console.error("Failed to open a link from the Kora review", error);
        });
        return false;
      }}
      onMessage={(event) => onMessage(event.nativeEvent.data)}
    />
  );
}

import { KORA_CLOSE_REQUEST_EVENT } from "@alliance/common/kora";
import { useImperativeHandle, useRef, type Ref } from "react";
import { Linking } from "react-native";
import { WebView } from "react-native-webview";

export type KoraWebViewHandle = {
  /** Asks a listening page to save and close; the page's messages say what it did. */
  requestClose: () => void;
};

export type KoraWebViewProps = {
  uri: string;
  onMessage: (message: string) => void;
  /** Hears that the page itself, not something on it, couldn't load. */
  onLoadFailed: () => void;
  /** Whether the WebView loads `url` itself; any other page opens in the phone's browser. */
  keepsUrl: (url: string) => boolean;
  ref?: Ref<KoraWebViewHandle>;
};

export function KoraWebView({
  uri,
  onMessage,
  onLoadFailed,
  keepsUrl,
  ref,
}: KoraWebViewProps) {
  const webView = useRef<WebView>(null);
  useImperativeHandle(ref, () => ({
    requestClose: () =>
      webView.current?.injectJavaScript(
        `window.dispatchEvent(new Event(${JSON.stringify(KORA_CLOSE_REQUEST_EVENT)}));true;`,
      ),
  }));
  return (
    <WebView
      ref={webView}
      source={{ uri }}
      style={{ flex: 1 }}
      bounces={false}
      allowsFullscreenVideo
      onShouldStartLoadWithRequest={(request) => {
        if (request.isTopFrame === false || keepsUrl(request.url)) return true;
        Linking.openURL(request.url).catch((error: unknown) => {
          console.error("Failed to open a link from the Kora review", error);
        });
        return false;
      }}
      onError={onLoadFailed}
      onHttpError={onLoadFailed}
      onMessage={(event) => onMessage(event.nativeEvent.data)}
    />
  );
}

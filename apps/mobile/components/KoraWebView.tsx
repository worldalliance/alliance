import { KORA_CLOSE_REQUEST_EVENT } from "@alliance/common/kora";
import { useImperativeHandle, useRef, type Ref } from "react";
import { WebView } from "react-native-webview";

export type KoraWebViewHandle = {
  /** Asks a listening page to save and close; the page's messages say what it did. */
  requestClose: () => void;
};

export type KoraWebViewProps = {
  uri: string;
  onMessage: (message: string) => void;
  ref?: Ref<KoraWebViewHandle>;
};

export function KoraWebView({ uri, onMessage, ref }: KoraWebViewProps) {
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
      onMessage={(event) => onMessage(event.nativeEvent.data)}
    />
  );
}

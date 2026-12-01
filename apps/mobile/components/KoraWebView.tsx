import { WebView } from "react-native-webview";

export type KoraWebViewProps = {
  uri: string;
  onMessage: (message: string) => void;
};

export function KoraWebView({ uri, onMessage }: KoraWebViewProps) {
  return (
    <WebView
      source={{ uri }}
      style={{ flex: 1 }}
      bounces={false}
      onMessage={(event) => onMessage(event.nativeEvent.data)}
    />
  );
}

import { KoraWebViewMessage } from "@alliance/common/kora";
import { renderHook } from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";
import { useKoraWebViewClose } from "./koraWebView";

afterEach(() => {
  delete window.ReactNativeWebView;
});

test("gives no close outside the mobile app", () => {
  expect(renderHook(() => useKoraWebViewClose(true)).result.current).toBeNull();
});

test("tells the mobile app while the page shows its close button, and closes on request", () => {
  const sent: string[] = [];
  window.ReactNativeWebView = {
    postMessage: (message) => void sent.push(message),
  };
  const { result, rerender, unmount } = renderHook(
    ({ shown }) => useKoraWebViewClose(shown),
    { initialProps: { shown: false } },
  );
  expect(sent).toEqual([]);
  rerender({ shown: true });
  expect(sent).toEqual([KoraWebViewMessage.Ready]);
  result.current?.();
  unmount();
  expect(sent).toEqual([
    KoraWebViewMessage.Ready,
    KoraWebViewMessage.Close,
    KoraWebViewMessage.Gone,
  ]);
});

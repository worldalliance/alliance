import { KORA_CLOSE_SAVE_TIMEOUT_MS } from "@alliance/common/kora";
import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, jest, test } from "bun:test";
import { useKoraWebViewBack } from "./useKoraWebViewBack";

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const setup = (pageReady: boolean) => {
  const calls = { requests: 0, closes: 0 };
  const webView = {
    current: { requestClose: () => void calls.requests++ },
  };
  const hook = renderHook(() =>
    useKoraWebViewBack({
      pageReady,
      webView,
      onClose: () => void calls.closes++,
    }),
  );
  return { calls, hook };
};

test("closes at once while the page isn't showing its close button", () => {
  const { calls, hook } = setup(false);
  hook.result.current.back();
  expect(calls).toEqual({ requests: 0, closes: 1 });
});

test("asks a ready page to close, and closes once when it does", () => {
  const { calls, hook } = setup(true);
  hook.result.current.back();
  expect(calls).toEqual({ requests: 1, closes: 0 });
  hook.result.current.pageClosed();
  jest.advanceTimersByTime(KORA_CLOSE_SAVE_TIMEOUT_MS + 1000);
  expect(calls).toEqual({ requests: 1, closes: 1 });
});

test("closes by itself once when the page never answers, however often back is pressed", () => {
  const { calls, hook } = setup(true);
  hook.result.current.back();
  hook.result.current.back();
  jest.advanceTimersByTime(KORA_CLOSE_SAVE_TIMEOUT_MS + 999);
  expect(calls.closes).toBe(0);
  jest.advanceTimersByTime(1);
  expect(calls).toEqual({ requests: 2, closes: 1 });
});

test("doesn't close after unmounting", () => {
  const { calls, hook } = setup(true);
  hook.result.current.back();
  hook.unmount();
  jest.advanceTimersByTime(KORA_CLOSE_SAVE_TIMEOUT_MS + 1000);
  expect(calls.closes).toBe(0);
});

test("leaves closing to a page that took the request, and asks again on the next back", () => {
  const { calls, hook } = setup(true);
  hook.result.current.back();
  hook.result.current.pageHandled();
  jest.advanceTimersByTime(KORA_CLOSE_SAVE_TIMEOUT_MS + 1000);
  expect(calls).toEqual({ requests: 1, closes: 0 });
  hook.result.current.back();
  jest.advanceTimersByTime(KORA_CLOSE_SAVE_TIMEOUT_MS + 1000);
  expect(calls).toEqual({ requests: 2, closes: 1 });
});

import {
  KORA_BELOW_READY_EVENT,
  KORA_CLOSE_REQUEST_EVENT,
  KORA_CLOSE_SAVE_TIMEOUT_MS,
  KoraWebViewMessage,
  type KoraBelowReady,
} from "@alliance/common/kora";
import { SWIPE_HINT_KEY } from "@alliance/shared/lib/useOnceHint";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, jest, test } from "bun:test";
import {
  KoraCloseState,
  registerKoraWebViewFlush,
  useKoraAppBelow,
  useKoraCloseState,
  useKoraWebViewClose,
  useKoraWebViewKeyboard,
} from "./koraWebView";

const innerHeight = Object.getOwnPropertyDescriptor(window, "innerHeight");

afterEach(() => {
  cleanup();
  delete window.ReactNativeWebView;
  jest.useRealTimers();
  Reflect.deleteProperty(window, "innerHeight");
  if (innerHeight) Object.defineProperty(window, "innerHeight", innerHeight);
  Reflect.deleteProperty(document, "fullscreenElement");
  Reflect.deleteProperty(document, "exitFullscreen");
});

const page = () => document.body.appendChild(document.createElement("div"));

const inApp = () => {
  const sent: string[] = [];
  window.ReactNativeWebView = {
    postMessage: (message) => void sent.push(message),
  };
  return sent;
};

const settle = () => act(() => new Promise((r) => setTimeout(r, 0)));

test("gives no close outside the mobile app", () => {
  expect(renderHook(() => useKoraWebViewClose(true)).result.current).toBeNull();
});

test("tells the mobile app while the page shows its close button, and closes on request", async () => {
  const sent = inApp();
  const { result, rerender, unmount } = renderHook(
    ({ shown }) => useKoraWebViewClose(shown),
    { initialProps: { shown: false } },
  );
  expect(sent).toEqual([]);
  rerender({ shown: true });
  expect(sent).toEqual([KoraWebViewMessage.Ready]);
  result.current?.();
  await settle();
  unmount();
  expect(sent).toEqual([
    KoraWebViewMessage.Ready,
    KoraWebViewMessage.Close,
    KoraWebViewMessage.Gone,
  ]);
});

test("saves pending answers before the app closes the page", async () => {
  const sent = inApp();
  let save = () => {};
  const unregister = registerKoraWebViewFlush(
    () => new Promise<void>((resolve) => (save = resolve)),
  );
  const { result } = renderHook(() => useKoraWebViewClose(true));
  result.current?.();
  await settle();
  expect(sent).toEqual([KoraWebViewMessage.Ready]);
  save();
  await settle();
  expect(sent).toEqual([KoraWebViewMessage.Ready, KoraWebViewMessage.Close]);
  unregister();
});

test("freezes the page while it saves, closing once however often it's asked", async () => {
  const sent = inApp();
  const content = page();
  let save = () => {};
  let saves = 0;
  const unregister = registerKoraWebViewFlush(() => {
    saves++;
    return new Promise<void>((resolve) => (save = resolve));
  });
  const { result } = renderHook(() => useKoraWebViewClose(true));
  result.current?.();
  expect(content.inert).toBe(true);
  result.current?.();
  save();
  await settle();
  expect(saves).toBe(1);
  expect(sent).toEqual([KoraWebViewMessage.Ready, KoraWebViewMessage.Close]);
  unregister();
  content.remove();
});

test("fades the frozen page, except over a page the app has drawn beneath it", async () => {
  inApp();
  const content = page();
  const { result, unmount } = renderHook(() => useKoraWebViewClose(true));
  result.current?.();
  expect(content.style.opacity).toBe("0.6");
  unmount();
  expect(content.style.opacity).toBe("");

  content.dataset.revealsApp = "true";
  const over = renderHook(() => useKoraWebViewClose(true));
  over.result.current?.();
  expect(content.inert).toBe(true);
  expect(content.style.opacity).toBe("");
  over.unmount();
  content.remove();
});

test("shares the swipe hint's record with the app", async () => {
  localStorage.removeItem(SWIPE_HINT_KEY);
  const sent = inApp();
  const { result } = renderHook(() =>
    useKoraAppBelow(KoraWebViewMessage.NextHome),
  );
  const answer = (swipeHintSeen: boolean) =>
    act(
      () =>
        void window.dispatchEvent(
          new CustomEvent<KoraBelowReady>(KORA_BELOW_READY_EVENT, {
            detail: { message: KoraWebViewMessage.NextHome, swipeHintSeen },
          }),
        ),
    );
  const { hintStorage } = result.current;
  answer(false);
  expect(result.current.ready).toBe(true);
  expect(await hintStorage.getItem(SWIPE_HINT_KEY)).toBeNull();
  answer(true);
  expect(await hintStorage.getItem(SWIPE_HINT_KEY)).not.toBeNull();

  await hintStorage.setItem(SWIPE_HINT_KEY, "1");
  expect(sent).toContain(KoraWebViewMessage.HintShown);
  localStorage.removeItem(SWIPE_HINT_KEY);
});

test("says it's saving once the save takes a second", async () => {
  jest.useFakeTimers();
  inApp();
  const unregister = registerKoraWebViewFlush(() => new Promise(() => {}));
  const { result } = renderHook(() => ({
    close: useKoraWebViewClose(true),
    state: useKoraCloseState(),
  }));
  act(() => result.current.close?.());
  expect(result.current.state).toBe(KoraCloseState.Saving);
  act(() => jest.advanceTimersByTime(1000));
  expect(result.current.state).toBe(KoraCloseState.SavingSlow);
  unregister();
});

test("stays open and editable when a save hangs past its timeout", async () => {
  jest.useFakeTimers();
  const sent = inApp();
  const content = page();
  const unregister = registerKoraWebViewFlush(() => new Promise(() => {}));
  const { result } = renderHook(() => ({
    close: useKoraWebViewClose(true),
    state: useKoraCloseState(),
  }));
  act(() => result.current.close?.());
  await act(async () => jest.advanceTimersByTime(KORA_CLOSE_SAVE_TIMEOUT_MS));
  expect(sent).toEqual([KoraWebViewMessage.Ready]);
  expect(result.current.state).toBe(KoraCloseState.Failed);
  expect(content.inert).toBe(false);
  unregister();
  content.remove();
});

test("stays open without the failure when a save that outlasted its timeout lands", async () => {
  jest.useFakeTimers();
  const sent = inApp();
  let save = () => {};
  const unregister = registerKoraWebViewFlush(
    () => new Promise<void>((resolve) => (save = resolve)),
  );
  const { result } = renderHook(() => ({
    close: useKoraWebViewClose(true),
    state: useKoraCloseState(),
  }));
  act(() => result.current.close?.());
  await act(async () => jest.advanceTimersByTime(KORA_CLOSE_SAVE_TIMEOUT_MS));
  expect(result.current.state).toBe(KoraCloseState.Failed);
  await act(async () => save());
  expect(sent).toEqual([KoraWebViewMessage.Ready]);
  expect(result.current.state).toBe(KoraCloseState.Idle);
  unregister();
});

test("a close attempt ends with the page that started it", async () => {
  jest.useFakeTimers();
  const sent = inApp();
  const content = page();
  let save = () => {};
  const unregister = registerKoraWebViewFlush(
    () => new Promise<void>((resolve) => (save = resolve)),
  );
  const { result, unmount } = renderHook(() => useKoraWebViewClose(true));
  const state = renderHook(() => useKoraCloseState()).result;
  act(() => result.current?.());
  unmount();
  act(() => jest.advanceTimersByTime(1000));
  await act(async () => save());
  expect(sent).toEqual([KoraWebViewMessage.Ready, KoraWebViewMessage.Gone]);
  expect(state.current).toBe(KoraCloseState.Idle);
  expect(content.inert).toBe(false);
  unregister();
  content.remove();
});

test("stays open when a save fails, and closes once a retry saves", async () => {
  const sent = inApp();
  let fail = true;
  const unregister = registerKoraWebViewFlush(() =>
    fail ? Promise.reject(new Error("offline")) : Promise.resolve(),
  );
  const { result } = renderHook(() => ({
    close: useKoraWebViewClose(true),
    state: useKoraCloseState(),
  }));
  act(() => result.current.close?.());
  await settle();
  expect(result.current.state).toBe(KoraCloseState.Failed);
  expect(sent).toEqual([KoraWebViewMessage.Ready]);
  fail = false;
  act(() => result.current.close?.());
  await settle();
  expect(sent).toEqual([KoraWebViewMessage.Ready, KoraWebViewMessage.Close]);
  unregister();
});

test("the app's close request is acknowledged, saves, then closes", async () => {
  const sent = inApp();
  let save = () => {};
  const unregister = registerKoraWebViewFlush(
    () => new Promise<void>((resolve) => (save = resolve)),
  );
  renderHook(() => useKoraWebViewClose(true));
  act(() => void window.dispatchEvent(new Event(KORA_CLOSE_REQUEST_EVENT)));
  await settle();
  expect(sent).toEqual([
    KoraWebViewMessage.Ready,
    KoraWebViewMessage.CloseHandled,
  ]);
  save();
  await settle();
  expect(sent).toEqual([
    KoraWebViewMessage.Ready,
    KoraWebViewMessage.CloseHandled,
    KoraWebViewMessage.Close,
  ]);
  unregister();
});

test("tells the mobile app when the page unloads", () => {
  const sent = inApp();
  renderHook(() => useKoraWebViewClose(true));
  window.dispatchEvent(new Event("pagehide"));
  expect(sent).toEqual([KoraWebViewMessage.Ready, KoraWebViewMessage.Gone]);
});

test("the app's close request leaves fullscreen video instead of closing, and says it took the request", async () => {
  const sent = inApp();
  let exits = 0;
  Object.defineProperty(document, "fullscreenElement", {
    value: document.body,
    configurable: true,
  });
  document.exitFullscreen = async () => void exits++;
  renderHook(() => useKoraWebViewClose(true));
  window.dispatchEvent(new Event(KORA_CLOSE_REQUEST_EVENT));
  await settle();
  expect(exits).toBe(1);
  expect(sent).toEqual([
    KoraWebViewMessage.Ready,
    KoraWebViewMessage.CloseHandled,
  ]);
});

test("ignores the app's close request while the page isn't showing its close button", async () => {
  const sent = inApp();
  renderHook(() => useKoraWebViewClose(false));
  window.dispatchEvent(new Event(KORA_CLOSE_REQUEST_EVENT));
  await settle();
  expect(sent).toEqual([]);
});

test("keeps the focused field in view when the app shrinks the page for the keyboard", () => {
  inApp();
  const resize = (height: number) => {
    Object.defineProperty(window, "innerHeight", {
      value: height,
      configurable: true,
    });
    window.dispatchEvent(new Event("resize"));
  };
  resize(800);
  renderHook(() => useKoraWebViewKeyboard());
  const field = document.createElement("textarea");
  document.body.append(field);
  const scrolled: unknown[] = [];
  field.scrollIntoView = (arg) => void scrolled.push(arg);
  field.focus();
  resize(500);
  expect(scrolled).toEqual([{ block: "center" }]);
  resize(800);
  expect(scrolled).toHaveLength(1);
  field.blur();
  resize(500);
  expect(scrolled).toHaveLength(1);
  field.remove();
});

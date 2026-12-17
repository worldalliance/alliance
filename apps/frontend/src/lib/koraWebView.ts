import {
  KORA_BELOW_READY_EVENT,
  KORA_CLOSE_REQUEST_EVENT,
  KORA_CLOSE_SAVE_TIMEOUT_MS,
  koraBelowReadySchema,
  KoraWebViewMessage,
} from "@alliance/common/kora";
import { type HintStorage } from "@alliance/shared/lib/useOnceHint";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { localFlowStorage } from "../components/taskflow/localFlowStorage";

declare global {
  interface Window {
    /** Set by the mobile app's WebView. */
    ReactNativeWebView?: { postMessage: (message: string) => void };
  }
}

// The mobile app's development web build shows the page in a frame instead.
const inDevFrame = () => import.meta.env.DEV && window.parent !== window;

const post = (message: KoraWebViewMessage) => postKoraWebViewMessage(message);

/** Tells the mobile app showing the page something; `KoraWebViewMessage` holds what it can be told. */
export const postKoraWebViewMessage = (message: string) => {
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(message);
  else window.parent.postMessage(message, "*");
};

const noSubscription = () => () => {};

const flushes = new Set<() => Promise<void>>();

/** Runs `flush` before the page tells the app to close, since the app discards the page without unmounting it. Returns the unregister. */
export function registerKoraWebViewFlush(
  flush: () => Promise<void>,
): () => void {
  flushes.add(flush);
  return () => void flushes.delete(flush);
}

export enum KoraCloseState {
  Idle = "idle",
  Saving = "saving",
  /** Saving for longer than a member waits without being told. */
  SavingSlow = "saving_slow",
  /** The save failed or timed out, so the page stays open and asks the member. */
  Failed = "failed",
  Closed = "closed",
}

const SLOW_SAVE_MS = 1000;

const CAN_START_CLOSE: Record<KoraCloseState, boolean> = {
  [KoraCloseState.Idle]: true,
  [KoraCloseState.Saving]: false,
  [KoraCloseState.SavingSlow]: false,
  [KoraCloseState.Failed]: true,
  [KoraCloseState.Closed]: false,
};

/** Whether a close is under way or waiting on the member, so its status, not the review tool, reports the save. */
export const KORA_CLOSE_REPORTS_SAVE: Record<KoraCloseState, boolean> = {
  [KoraCloseState.Idle]: false,
  [KoraCloseState.Saving]: true,
  [KoraCloseState.SavingSlow]: true,
  [KoraCloseState.Failed]: true,
  [KoraCloseState.Closed]: true,
};

/** Marks the element that stays out of the frozen page, so the member hears and sees the close's status. */
export const KORA_CLOSE_STATUS_ATTR = "data-kora-close-status";

let closeState = KoraCloseState.Idle;
const closeStateListeners = new Set<() => void>();

const setCloseState = (next: KoraCloseState) => {
  closeState = next;
  closeStateListeners.forEach((listener) => listener());
};

export const useKoraCloseState = () =>
  useSyncExternalStore(
    (listener) => {
      closeStateListeners.add(listener);
      return () => void closeStateListeners.delete(listener);
    },
    () => closeState,
    () => KoraCloseState.Idle,
  );

let frozen: HTMLElement[] = [];

const unfreeze = () => {
  for (const element of frozen) {
    element.inert = false;
    element.style.opacity = "";
  }
  frozen = [];
};

// An answer changed while the save runs would be lost when the app closes.
// The status and its ancestors stay out, since an inert ancestor hides it.
const freeze = () => {
  unfreeze();
  const status = document.querySelector(`[${KORA_CLOSE_STATUS_ATTR}]`);
  const outside = (parent: Element): HTMLElement[] =>
    [...parent.children].flatMap((element) => {
      if (!(element instanceof HTMLElement) || element === status) return [];
      return status && element.contains(status) ? outside(element) : [element];
    });
  frozen = outside(document.body);
  // Faded, a screen the app has drawn a page beneath would let it through.
  const fades = document.querySelector("[data-reveals-app]") === null;
  for (const element of frozen) {
    element.inert = true;
    if (fades) element.style.opacity = "0.6";
  }
};

export const closeKoraWebViewNow = () => {
  freeze();
  setCloseState(KoraCloseState.Closed);
  post(KoraWebViewMessage.Close);
};

// Bumped when a page's close goes away, so its pending attempt doesn't act on the next page.
let closeAttempt = 0;

// Where focus goes back to when a late save clears the failure under its buttons.
let focusBeforeClose: Element | null = null;

export const closeKoraWebView = async () => {
  if (!CAN_START_CLOSE[closeState]) return;
  if (closeState === KoraCloseState.Idle) {
    focusBeforeClose = document.activeElement;
  }
  const attempt = ++closeAttempt;
  freeze();
  setCloseState(KoraCloseState.Saving);
  const slow = setTimeout(() => {
    if (attempt === closeAttempt) setCloseState(KoraCloseState.SavingSlow);
  }, SLOW_SAVE_MS);
  const saving = Promise.all([...flushes].map((flush) => flush())).then(
    () => true,
    () => false,
  );
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const saved = await Promise.race([
    saving,
    new Promise<boolean>((resolve) => {
      timeout = setTimeout(() => resolve(false), KORA_CLOSE_SAVE_TIMEOUT_MS);
    }),
  ]);
  clearTimeout(timeout);
  clearTimeout(slow);
  if (attempt !== closeAttempt) return;
  if (saved) return closeKoraWebViewNow();
  unfreeze();
  setCloseState(KoraCloseState.Failed);
  if ((await saving) && attempt === closeAttempt) clearKoraCloseFailure();
};

/** A save landed after a close gave up on it: the failure message goes, and closing is the member's call again. */
export const clearKoraCloseFailure = () => {
  if (closeState !== KoraCloseState.Failed) return;
  const statusHadFocus = document
    .querySelector(`[${KORA_CLOSE_STATUS_ATTR}]`)
    ?.contains(document.activeElement);
  setCloseState(KoraCloseState.Idle);
  if (statusHadFocus && focusBeforeClose instanceof HTMLElement) {
    focusBeforeClose.focus();
  }
};

const resetClose = () => {
  closeAttempt++;
  unfreeze();
  setCloseState(KoraCloseState.Idle);
};

/**
 * Null outside the mobile app's WebView; inside it, closes the WebView once
 * pending answers are saved, and keeps it open if they can't be, for
 * `KoraWebViewCloseStatus` to ask the member. `shown` is whether the page
 * shows its own close button, and so whether the app's back button asks the
 * page to close.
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
    // Android's back leaves fullscreen video before it leaves the review.
    const onRequest = () => {
      post(KoraWebViewMessage.CloseHandled);
      void (document.fullscreenElement
        ? document.exitFullscreen()
        : closeKoraWebView());
    };
    window.addEventListener(KORA_CLOSE_REQUEST_EVENT, onRequest);
    // A reload, a redirect or a failed load replaces the page without unmounting it.
    const onPageHide = () => post(KoraWebViewMessage.Gone);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener(KORA_CLOSE_REQUEST_EVENT, onRequest);
      window.removeEventListener("pagehide", onPageHide);
      resetClose();
      post(KoraWebViewMessage.Gone);
    };
  }, [inApp, shown]);
  return inApp ? () => void closeKoraWebView() : null;
}

export type KoraAppBelow = {
  /** Whether the app has drawn the page the end of the review leads to. */
  ready: boolean;
  /** The swipe hint's record, shared with the app. Answers rightly once `ready`. */
  hintStorage: HintStorage;
};

/**
 * Posts `message`, which names the page the end of the review leads to, for
 * the mobile app to draw beneath its WebView. The app's development web build
 * can't answer, so it counts as ready.
 */
export function useKoraAppBelow(message: string | null): KoraAppBelow {
  const [drawn, setDrawn] = useState<string | null>(null);
  const hintSeenInApp = useRef(false);
  const [hintStorage] = useState<HintStorage>(() => ({
    getItem: async (key) =>
      hintSeenInApp.current ? "1" : localFlowStorage.getItem(key),
    setItem: (key, value) => {
      post(KoraWebViewMessage.HintShown);
      return localFlowStorage.setItem(key, value);
    },
  }));
  useEffect(() => {
    if (message === null) return;
    const onReady = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const answer = koraBelowReadySchema.safeParse(event.detail);
      if (!answer.success || answer.data.message !== message) return;
      hintSeenInApp.current = answer.data.swipeHintSeen;
      setDrawn(message);
    };
    window.addEventListener(KORA_BELOW_READY_EVENT, onReady);
    postKoraWebViewMessage(message);
    return () => window.removeEventListener(KORA_BELOW_READY_EVENT, onReady);
  }, [message]);
  return {
    ready:
      message !== null &&
      (drawn === message || window.ReactNativeWebView === undefined),
    hintStorage,
  };
}

/**
 * Inside the mobile app's WebView, keeps the focused field in view as the app
 * shrinks the page for the keyboard. The browser scrolls the field into view
 * as the keyboard opens, before the page shrinks, so the shrink can hide it.
 */
export function useKoraWebViewKeyboard(): void {
  const inApp = useSyncExternalStore(
    noSubscription,
    () => window.ReactNativeWebView !== undefined,
    () => false,
  );
  useEffect(() => {
    if (!inApp) return;
    let height = window.innerHeight;
    const onResize = () => {
      const shrank = window.innerHeight < height;
      height = window.innerHeight;
      const focused = document.activeElement;
      if (shrank && focused?.matches("input, textarea, [contenteditable]")) {
        focused.scrollIntoView({ block: "center" });
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [inApp]);
}

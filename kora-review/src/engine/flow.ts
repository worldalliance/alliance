import type { FlowCtx, Late } from "./context.js";
import type { Screen, Transcript } from "./types.js";

export function createFlow(ctx: FlowCtx) {
  const {
    o,
    S,
    addTranscript,
    allReviewed,
    app,
    clamp,
    cur,
    isDestroyed,
    doc,
    ensure,
    firstPendingIndex,
    iso,
    needsMore,
    nextPendingIndex,
    on,
    refreshList,
    removeTranscripts,
    res,
    reviewed,
    restore,
    rootEl,
  } = ctx;
  const closePicker: Late["closePicker"] = (...args) =>
    ctx.late().closePicker(...args);
  const playOpener: Late["playOpener"] = (...args) =>
    ctx.late().playOpener(...args);
  const needsWarning: Late["needsWarning"] = (...args) =>
    ctx.late().needsWarning(...args);
  const renderExit: Late["renderExit"] = (...args) =>
    ctx.late().renderExit(...args);
  const renderLoading: Late["renderLoading"] = (...args) =>
    ctx.late().renderLoading(...args);
  const renderProfile: Late["renderProfile"] = (...args) =>
    ctx.late().renderProfile(...args);
  const renderReview: Late["renderReview"] = (...args) =>
    ctx.late().renderReview(...args);
  const renderStop: Late["renderStop"] = (...args) =>
    ctx.late().renderStop(...args);
  const renderWarning: Late["renderWarning"] = (...args) =>
    ctx.late().renderWarning(...args);

  const changed = () => {
    if (!isDestroyed() && S.mounted) o.onChange();
  };

  /* ---------- Router ---------- */
  function go(screen: Screen, opts?: { then: string }) {
    bankTime();
    const was = S.screen;
    S.screen = screen;
    closePicker();
    // The host replaces the tool with its own finished screen on onComplete.
    if (screen === "finish") app.replaceChildren();
    else if (screen === "loading") renderLoading({ failed: false });
    else if (screen === "warning" && opts) renderWarning(opts);
    else if (screen === "profile") renderProfile();
    else if (screen === "exit") renderExit();
    else if (screen === "stop") renderStop({ failed: false });
    focusScreen();
    if (was === "review") changed(); // currentTranscriptId is now null
  }
  // After the first screen, a new screen takes focus at its heading, so keyboard and screen reader users land there.
  function focusScreen() {
    if (!S.mounted) return;
    const a = doc.activeElement;
    if (a && a !== doc.body && !rootEl.contains(a)) return;
    const t = app.querySelector<HTMLElement>("[data-focus]");
    if (t) t.focus({ preventScroll: true });
  }
  function openTranscript(i: number) {
    if (!S.list.length) return;
    const target = S.list[clamp(i, 0, S.list.length - 1)];
    if (needsWarning(target)) {
      go("warning", { then: target.id });
      return;
    }
    bankTime();
    const wasStarted = !!res(target).startedAt;
    S.idx = clamp(i, 0, S.list.length - 1);
    S.screen = "review";
    closePicker();
    const t = cur();
    ensure(t).startedAt ||= iso();
    renderReview(!wasStarted);
    if (doc.visibilityState !== "hidden") openedAt = Date.now();
    focusScreen();
    playOpener();
    changed();
  }

  // Time on each pair: visible time with it open, banked into its result when the reviewer leaves it, hides the page, or saves it.
  let openedAt: number | null = null;
  function bankTime() {
    const at = openedAt;
    openedAt = null;
    if (!at || S.screen !== "review" || !cur()) return;
    const t = cur();
    if (res(t).status === "done") return;
    const r = ensure(t);
    r.timeMs = (r.timeMs || 0) + (Date.now() - at);
    r.startedAt ||= new Date(at).toISOString();
  }
  on(doc, "visibilitychange", () => {
    if (doc.visibilityState === "hidden") {
      bankTime();
      o.onHidden();
    } else if (S.screen === "review") openedAt = Date.now();
  });
  /* ---------- Flow: profile first, then pairs, then the exit survey, then complete ---------- */
  const needsProfile = () => o.collectProfile && !S.profile;
  const needsExit = () => o.collectExitSurvey && !S.exitSurvey;
  function startReviewing() {
    if (needsProfile()) {
      go("profile");
      return;
    }
    const i = firstPendingIndex();
    if (i === -1) finishFlow();
    else openTranscript(i);
  }
  function goNext() {
    const i = nextPendingIndex();
    if (i === -1) finishFlow();
    else openTranscript(i);
  }
  function finishFlow() {
    if (!allReviewed()) {
      const i = firstPendingIndex();
      if (i !== -1) openTranscript(i);
      else if (needsMore()) void fetchNext();
      return;
    }
    if (needsExit()) {
      go("exit");
      return;
    }
    complete();
  }
  let fetching = false;
  async function fetchNext() {
    if (fetching) return;
    fetching = true;
    go("loading");
    try {
      const item = await o.next();
      if (isDestroyed()) return;
      if (item) addTranscript(item);
      else S.exhausted = true;
    } catch {
      if (!isDestroyed()) renderLoading({ failed: true });
      return;
    } finally {
      fetching = false;
    }
    finishFlow();
  }
  /** Pairs the host took out of the assignment leave silently; the reviewer moves on if they were on one. */
  function remove(ids: string[]) {
    const shown = S.screen === "review" ? cur()?.id : undefined;
    removeTranscripts(ids);
    const i = shown ? S.list.findIndex((t) => t.id === shown) : -1;
    if (i !== -1) S.idx = i;
    else if (S.screen === "review" || S.screen === "warning") finishFlow();
  }
  const hasDraft = (t: Transcript) =>
    !reviewed(res(t)) &&
    (Object.keys(res(t).answers).length > 0 ||
      (S.reactions[t.id] ?? []).length > 0);
  // The host releases the pair in progress, so the reviewer confirms before losing a draft of it.
  function stopHere() {
    if (S.screen === "review" && cur() && hasDraft(cur())) go("stop");
    else void confirmStop();
  }
  let stopping = false;
  async function confirmStop() {
    if (stopping || !o.stop) return;
    stopping = true;
    try {
      await o.stop();
      if (isDestroyed()) return;
    } catch {
      if (!isDestroyed()) renderStop({ failed: true });
      return;
    } finally {
      stopping = false;
    }
    removeTranscripts(S.all.filter((t) => !reviewed(res(t))).map((t) => t.id));
    S.exhausted = true;
    finishFlow();
  }

  function complete() {
    const first = !S.isDone;
    S.isDone = true;
    go("finish");
    if (first && !isDestroyed()) o.onChange();
    o.onComplete();
  }

  /* ---------- Boot ---------- */
  function start() {
    restore(o.savedExport);
    refreshList();
    const saved = o.savedExport;
    const fresh = !S.all.some((t) => res(t).startedAt);
    if (S.isDone) {
      go("finish");
      o.onComplete();
    } else if (allReviewed()) finishFlow();
    else if (needsProfile()) go("profile");
    else {
      const i =
        saved && saved.currentTranscriptId
          ? S.list.findIndex((t) => t.id === saved.currentTranscriptId)
          : -1;
      if (i >= 0 && !reviewed(res(S.list[i]))) openTranscript(i);
      else startReviewing();
    }
    S.mounted = true;
    // Boot changes don't save, so a first pair opened here saves its start once mounted.
    if (fresh && S.screen === "review") changed();
  }

  return {
    bankTime,
    changed,
    complete,
    confirmStop,
    fetchNext,
    finishFlow,
    go,
    goNext,
    openTranscript,
    remove,
    start,
    startReviewing,
    stopHere,
  };
}

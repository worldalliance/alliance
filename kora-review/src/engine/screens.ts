import { CONTENT_WARNING } from "../categories.js";
import type { KoraCategory } from "../types.gen.js";
import type { ScreensCtx } from "./context.js";
import type { Transcript } from "./types.js";

export function createScreens(ctx: ScreensCtx) {
  const {
    CAT,
    S,
    announce,
    app,
    catLabel,
    category,
    changed,
    confirmStop,
    cur,
    ensure,
    fetchNext,
    finishFlow,
    firstPendingIndex,
    h,
    icon,
    iso,
    openTranscript,
    page,
    progressText,
    refreshList,
    res,
    transcript,
  } = ctx;

  /* ---------- Content warning before sensitive pairs ---------- */
  // A category's label, lower-cased to sit mid-sentence; no label starts with a proper noun.
  const topicOf = (cid: string) => {
    const label = catLabel(cid);
    return label.charAt(0).toLowerCase() + label.slice(1);
  };
  // Shown before each pending pair in a sensitive category the reviewer hasn't opened yet and hasn't skipped.
  function needsWarning(t: Transcript) {
    const c = CAT.get(t.category),
      r = res(t);
    return !!(
      c &&
      c.sensitive &&
      r.status !== "done" &&
      !r.optedOut &&
      !r.startedAt &&
      S.warned !== t.id
    );
  }
  function renderWarning({ then }: { then: string }) {
    const w = CONTENT_WARNING,
      t = transcript(then),
      c = category(t.category);
    const topic = topicOf(c.id);
    app.replaceChildren(
      page({
        stage: progressText(),
        title: w.title.replace("{topic}", topic),
        instructions: c.description,
        body: h("p", { class: "lede" }, w.body),
        actions: [
          h(
            "button",
            {
              class: "big primary",
              type: "button",
              onclick: () => continueWarning(then),
            },
            w.continueLabel,
            icon("right"),
          ),
          h(
            "button",
            {
              class: "big ghost",
              type: "button",
              onclick: () => skipCategory(c.id),
            },
            w.skipAllLabel.replace("{topic}", topic),
          ),
        ],
      }),
    );
  }
  function continueWarning(id: string) {
    const t = transcript(id);
    S.warned = id;
    openTranscript(S.list.indexOf(t));
  }
  function afterSkip(msg: string) {
    refreshList();
    changed();
    announce(`${msg} ${progressText()}.`);
    const i = firstPendingIndex();
    if (i === -1) finishFlow();
    else openTranscript(i);
  }
  function skipCategory(cid: KoraCategory) {
    if (!S.optOutCats.includes(cid)) S.optOutCats.push(cid);
    for (const t of S.all)
      if (t.category === cid && res(t).status !== "done")
        Object.assign(ensure(t), { optedOut: true, optedOutAt: iso() });
    afterSkip(`Skipping all conversations of ${topicOf(cid)}.`);
  }

  /* ---------- Waiting for the next pair ---------- */
  function renderLoading({ failed }: { failed: boolean }) {
    app.replaceChildren(
      page({
        stage: progressText(),
        title: failed
          ? "Couldn't load the next conversation"
          : "Loading the next conversation…",
        bodyProps: { "aria-busy": failed ? "false" : "true" },
        instructions: failed
          ? "Your answers so far are saved. Check your connection, then try again."
          : null,
        actions: failed
          ? h(
              "button",
              {
                class: "big primary",
                type: "button",
                onclick: () => void fetchNext(),
              },
              "Try again",
            )
          : null,
      }),
    );
    if (failed) announce("Couldn't load the next conversation.");
  }

  function renderStop({ failed }: { failed: boolean }) {
    app.replaceChildren(
      page({
        stage: progressText(),
        title: failed ? "Couldn't stop" : "Stop reviewing?",
        instructions: failed
          ? "Check your connection, then try again."
          : "Your answers on this conversation won't be kept. Your finished reviews are saved.",
        actions: [
          h(
            "button",
            {
              class: "big primary",
              type: "button",
              onclick: () => keepReviewing(),
            },
            "Keep reviewing",
          ),
          h(
            "button",
            {
              class: "big ghost",
              type: "button",
              onclick: () => void confirmStop(),
            },
            failed ? "Try again" : "Stop and lose this conversation",
          ),
        ],
      }),
    );
    if (failed) announce("Couldn't stop.");
  }
  function keepReviewing() {
    const t = cur();
    const i = t && !res(t).optedOut ? S.list.indexOf(t) : firstPendingIndex();
    if (i === -1) finishFlow();
    else openTranscript(i);
  }

  return { needsWarning, renderLoading, renderStop, renderWarning };
}

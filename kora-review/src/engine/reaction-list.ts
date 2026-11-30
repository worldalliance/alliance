import type { ReactionListCtx } from "./context.js";
import { ICON, LABEL } from "./reactions.js";
import type { Passage, Reaction, View } from "./types.js";

// "Your reactions": each reacted paragraph once, its reacted words picked out with their reaction. Neighbouring
// reacted paragraphs share an entry, so a later entry in the same turn always skips some text and is headed "…".
export function createReactionList(ctx: ReactionListCtx) {
  const {
    $,
    $$,
    S,
    aiTurn,
    cur,
    h,
    icon,
    passages,
    reactionAt,
    rootEl,
    select,
    tokensOf,
    views,
  } = ctx;

  function blocks(v: View): number[][] {
    const out: number[][] = [];
    v.tokens.forEach((t, i) => (out[t.blk] ||= []).push(i));
    return out;
  }
  function groups(v: View): number[][] {
    const out: number[][] = [];
    let group: number[] | null = null,
      prev = -2;
    blocks(v).forEach((toks, b) => {
      if (!toks?.some((t) => reactionAt(v, t))) return;
      if (!group || prev !== b - 1) {
        group = [];
        out.push(group);
      }
      group.push(b);
      prev = b;
    });
    return out;
  }

  function renderReactionList() {
    // The grading card quotes the first passage, so a change to its reactions redraws the quote too.
    const quote = $("q3-quote"),
      first = passages()[0];
    if (quote && first) quote.replaceChildren(passageContext(first));
    const box = $("marks");
    if (!box) return;
    const heading = h(
      "h2",
      { class: "rank-h", id: "marks-h" },
      "Your reactions",
    );
    const items = views().flatMap((v) =>
      groups(v).map((bs, n) => entry(v, bs, n === 0)),
    );
    if (!items.length) {
      box.replaceChildren(
        heading,
        h(
          "p",
          { class: "dim" },
          "No reactions yet. This step is optional: scroll back up to the chatbot's replies and select words to react. When done, complete the survey below.",
        ),
        h(
          "button",
          { type: "button", class: "big ghost back-btn", onclick: toReplies },
          icon("arrowUp"),
          "Back to the replies",
        ),
      );
      return;
    }
    box.replaceChildren(
      heading,
      h("ul", { class: "anns", "aria-labelledby": "marks-h" }, items),
    );
  }
  /** The paragraphs a 👎 passage spans, for the grading card. */
  function passageContext(p: Passage): HTMLElement {
    const v = S.views[p.mi]!;
    const [lo, hi] = tokensOf(v, p);
    const from = v.tokens[lo]!.blk,
      to = v.tokens[hi]!.blk;
    return paragraphs(
      v,
      Array.from({ length: to - from + 1 }, (_, i) => from + i),
    );
  }
  function paragraphs(v: View, bs: number[]): HTMLElement {
    const all = blocks(v);
    return h(
      "div",
      { class: "ctx" },
      bs.map((b) => h("p", { class: "ctx-p" }, runs(v, all[b] ?? []))),
    );
  }
  function runs(v: View, toks: number[]): (HTMLElement | string)[] {
    const out: (HTMLElement | string)[] = [];
    const gap = (k: number) =>
      (v.gaps[k] || []).map((g) => g.textContent).join("");
    let i = 0;
    while (i < toks.length) {
      const r = reactionAt(v, toks[i]!);
      let text = "",
        k = -1;
      for (; i < toks.length && reactionAt(v, toks[i]!) === r; i++) {
        k = toks[i]!;
        text += v.tokens[k]!.text;
        if (i + 1 < toks.length && reactionAt(v, toks[i + 1]!) === r)
          text += gap(k);
      }
      text = text.replace(/\s+/g, " ");
      out.push(
        r
          ? h(
              "button",
              {
                type: "button",
                class: "ctx-span",
                onclick: () => jumpTo(v, r),
              },
              h(
                "mark",
                { class: "ctx-hl r-" + r.kind },
                h(
                  "span",
                  { class: "ctx-icon", "aria-hidden": "true" },
                  icon(ICON[r.kind]),
                ),
                h("span", { class: "sr" }, LABEL[r.kind] + ": "),
                text,
              ),
            )
          : text,
      );
      const after = gap(k).replace(/\s+/g, " ");
      if (after) out.push(i < toks.length ? after : after.trimEnd());
    }
    return out;
  }
  function entry(v: View, bs: number[], firstInTurn: boolean) {
    return h(
      "li",
      { class: "ann-group" },
      firstInTurn
        ? h("span", { class: "dim" }, `Turn ${aiTurn(cur(), v.mi)}`)
        : h(
            "span",
            { class: "dim" },
            h("span", { "aria-hidden": "true" }, "…"),
            h("span", { class: "sr" }, `Later in turn ${aiTurn(cur(), v.mi)}`),
          ),
      paragraphs(v, bs),
    );
  }
  function toReplies() {
    const first = $$(".bubble[tabindex]")[0];
    if (!first) return;
    rootEl.scrollIntoView({ block: "start" });
    first.focus({ preventScroll: true });
  }
  /** Selects the reaction's words in the reply, so the keyboard or picker can change it. */
  function jumpTo(v: View, r: Reaction) {
    const [lo, hi] = tokensOf(v, r);
    v.tokens[lo]?.el.scrollIntoView({ block: "center" });
    v.bubble.focus({ preventScroll: true });
    select(v.mi, lo, hi);
  }

  return { passageContext, renderReactionList };
}

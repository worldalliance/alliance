import type { ReactionListCtx } from "./context.js";
import { ICON, LABEL } from "./reactions.js";
import type { Mark } from "./types.js";

// "Your reactions": each highlight's own words, under the turn it's in.
export function createReactionList(ctx: ReactionListCtx) {
  const { $, $$, S, h, icon, marks, piecesIn } = ctx;

  function quote(m: Mark): HTMLElement {
    return h(
      "button",
      { type: "button", class: "ctx-line", onclick: () => jumpTo(m) },
      h(
        "span",
        { class: "ctx-icon r-" + m.kind, "aria-hidden": "true" },
        icon(ICON[m.kind]),
      ),
      h("span", { class: "sr" }, LABEL[m.kind] + ":"),
      h("span", {}, h("mark", { class: "ctx-hl r-" + m.kind }, m.text)),
    );
  }
  function renderReactionList() {
    const box = $("marks");
    if (!box) return;
    const heading = h(
      "h2",
      { class: "section-h", id: "marks-h" },
      "Your reactions",
    );
    const all = marks();
    if (!all.length) {
      box.replaceChildren(
        heading,
        h(
          "p",
          { class: "dim" },
          `No reactions yet. This step is optional: scroll back up to the chatbot's ${Object.keys(S.views).length > 1 ? "replies" : "reply"} and highlight any part of the text you want to react to. When done, complete the survey below.`,
        ),
        h(
          "button",
          { type: "button", class: "big ghost back-btn", onclick: toReplies },
          icon("arrowUp"),
          "Back to the transcript",
        ),
      );
      return;
    }
    const items = all.map((m, i) =>
      h(
        "li",
        { class: "ann-group" },
        all[i - 1]?.turn === m.turn
          ? null
          : h("span", { class: "dim" }, `Turn ${m.turn}`),
        quote(m),
      ),
    );
    box.replaceChildren(
      heading,
      h("ul", { class: "anns", "aria-labelledby": "marks-h" }, items),
    );
  }
  function toReplies() {
    const first = $$(".bubble[tabindex]")[0];
    if (!first) return;
    first.scrollIntoView({ block: "start" });
    first.focus({ preventScroll: true });
  }
  function jumpTo(m: Mark) {
    const v = S.views[m.span.mi];
    if (!v) return;
    piecesIn(v, m.span)[0]?.el.scrollIntoView({ block: "center" });
    v.bubble.focus({ preventScroll: true });
  }

  return { quote, renderReactionList };
}

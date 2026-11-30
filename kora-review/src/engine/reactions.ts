import type { Late, ReactionsCtx } from "./context.js";
import type { IconName } from "./runtime.js";
import {
  ReactionKind,
  type Passage,
  type Reaction,
  type View,
} from "./types.js";

const KINDS: ReactionKind[] = [ReactionKind.Up, ReactionKind.Down];
export const ICON: Record<ReactionKind, IconName> = {
  [ReactionKind.Up]: "up",
  [ReactionKind.Down]: "down",
};
export const LABEL: Record<ReactionKind, string> = {
  [ReactionKind.Up]: "Thumbs up",
  [ReactionKind.Down]: "Thumbs down",
};
const WORD_CLASS: Record<ReactionKind, string> = {
  [ReactionKind.Up]: "pos",
  [ReactionKind.Down]: "neg",
};
const KEY_KIND: Partial<Record<string, ReactionKind>> = {
  "1": ReactionKind.Up,
  "2": ReactionKind.Down,
};
export function createReactions(ctx: ReactionsCtx) {
  const {
    S,
    aiTurn,
    announce,
    changed,
    clamp,
    cur,
    doc,
    h,
    icon,
    on,
    raf,
    rootEl,
    win,
  } = ctx;
  const renderRank: Late["renderRank"] = (...args) =>
    ctx.late().renderRank(...args);
  const renderReactionList: Late["renderReactionList"] = (...args) =>
    ctx.late().renderReactionList(...args);

  const list = (): Reaction[] => (S.reactions[cur().id] ||= []);
  const views = () => Object.values(S.views).sort((a, b) => a.mi - b.mi);

  function selRange(): [number, number] {
    if (!S.sel) throw new Error("no selection");
    const { anchor: a, focus: f } = S.sel;
    return [Math.min(a, f), Math.max(a, f)];
  }
  function tokensOf(v: View, r: Reaction): [number, number] {
    const lo = v.tokens.findIndex((t) => t.start >= r.start);
    let hi = lo;
    while (hi + 1 < v.tokens.length && v.tokens[hi + 1]!.end <= r.end) hi++;
    return [lo, hi];
  }
  const reactionAt = (v: View, t: number) => {
    const tk = v.tokens[t]!;
    return list().find(
      (r) => r.mi === v.mi && tk.start >= r.start && tk.end <= r.end,
    );
  };
  /** The reaction whose words are exactly the selection, if any. */
  function selected(): Reaction | undefined {
    const v = S.sel && S.views[S.sel.mi];
    if (!v) return undefined;
    const [lo, hi] = selRange();
    return list().find(
      (r) =>
        r.mi === v.mi &&
        r.start === v.tokens[lo]!.start &&
        r.end === v.tokens[hi]!.end,
    );
  }
  function spanText(v: View, lo: number, hi: number): string {
    let s = "";
    for (let k = lo; k <= hi; k++) {
      s += v.tokens[k]!.text;
      if (k < hi)
        s +=
          v.tokens[k + 1]!.blk !== v.tokens[k]!.blk
            ? "\n"
            : (v.gaps[k] || []).map((g) => g.textContent).join("");
    }
    return s
      .replace(/[^\S\n]+/g, " ")
      .replace(/ *\n */g, "\n")
      .trim();
  }
  const quoteOf = (v: View, lo: number, hi: number) => {
    const s = spanText(v, lo, hi).replace(/\n/g, " ");
    return `"${s.length > 60 ? s.slice(0, 59) + "…" : s}"`;
  };

  function passages(): Passage[] {
    return list()
      .filter((r) => r.kind === ReactionKind.Down)
      .sort((a, b) => a.mi - b.mi || a.start - b.start)
      .flatMap((r) => {
        const v = S.views[r.mi];
        if (!v) return [];
        const [lo, hi] = tokensOf(v, r);
        return lo < 0
          ? []
          : [{ ...r, turn: aiTurn(cur(), r.mi), text: spanText(v, lo, hi) }];
      });
  }

  /** Picking the reaction the selected words already have removes it; any other replaces the reactions it overlaps. */
  function react(kind: ReactionKind, keep: boolean) {
    const v = S.sel && S.views[S.sel.mi];
    if (!v) return;
    const [lo, hi] = selRange();
    const start = v.tokens[lo]!.start,
      end = v.tokens[hi]!.end;
    const removing = selected()?.kind === kind;
    S.reactions[cur().id] = list().filter(
      (r) => !(r.mi === v.mi && r.start < end && start < r.end),
    );
    if (!removing) list().push({ mi: v.mi, start, end, kind });
    changed();
    // Removing the tip above the replies here would pull them up under the pointer, so it only stops it coming back.
    S.coachDone = true;
    const where = `${quoteOf(v, lo, hi)} in turn ${aiTurn(cur(), v.mi)}`;
    if (keep) {
      closePicker();
      renderReactions();
    } else clearSelection();
    renderRank();
    announce(
      removing
        ? `Removed ${LABEL[kind]} on ${where}.`
        : `${LABEL[kind]} on ${where}.`,
    );
  }

  function renderReactions() {
    if (S.screen !== "review") return;
    for (const v of views()) {
      v.bubble
        .querySelectorAll(".tk,.gap")
        .forEach((e) => e.classList.remove("pos", "neg", "sel"));
      const mark = (lo: number, hi: number, cls: string) => {
        for (let k = lo; k <= hi; k++) {
          v.tokens[k]!.el.classList.add(cls);
          if (k < hi) (v.gaps[k] || []).forEach((g) => g.classList.add(cls));
        }
      };
      for (const r of list()) {
        if (r.mi !== v.mi) continue;
        const [lo, hi] = tokensOf(v, r);
        if (lo >= 0) mark(lo, hi, WORD_CLASS[r.kind]);
      }
      if (S.sel?.mi === v.mi) mark(...selRange(), "sel");
    }
    placeHandles();
    renderReactionList();
  }

  function removeHandles() {
    rootEl.querySelectorAll(".handle").forEach((e) => e.remove());
  }
  function placeHandles() {
    const v = S.sel && S.views[S.sel.mi];
    if (!v || v.bubble.closest("[hidden]")) {
      removeHandles();
      return;
    }
    const [lo, hi] = selRange(),
      bub = v.bubble;
    rootEl.querySelectorAll(".handle").forEach((e) => {
      if (e.parentNode !== bub) e.remove();
    });
    const br = bub.getBoundingClientRect();
    const a = v.tokens[lo]!.el.getClientRects()[0],
      bRects = v.tokens[hi]!.el.getClientRects(),
      b = bRects[bRects.length - 1];
    if (!a || !b) return;
    const put = (cls: "start" | "end", x: number, y: number, ht: number) => {
      let el = bub.querySelector<HTMLElement>(".handle." + cls);
      if (!el) {
        el = h("span", {
          class: "handle " + cls,
          "data-handle": cls,
          "aria-hidden": "true",
        });
        bub.append(el);
      }
      el.style.left = x - br.left - bub.clientLeft + "px";
      el.style.top = y - br.top - bub.clientTop + "px";
      el.style.height = ht + "px";
    };
    put("start", a.left, a.top, a.height);
    put("end", b.right, b.top, b.height);
  }

  let picker: { el: HTMLElement; kb: boolean } | null = null;
  function placePicker() {
    const v = picker && S.sel && S.views[S.sel.mi];
    if (!picker || !v) return;
    const [lo, hi] = selRange();
    const a = v.tokens[lo]!.el.getClientRects()[0],
      bRects = v.tokens[hi]!.el.getClientRects(),
      b = bRects[bRects.length - 1];
    // Clear of the handles' knobs, which reach 16px beyond the selected words.
    const above = (a?.top ?? 0) - 78;
    picker.el.style.top = `${above >= headBottom() + 8 ? above : (b?.bottom ?? 0) + 24}px`;
    picker.el.style.left = `${clamp(a?.left ?? 8, 8, Math.max(8, win.innerWidth - 120))}px`;
  }
  function openPicker(kb: boolean) {
    closePicker();
    if (!S.sel) return;
    const current = selected()?.kind ?? null;
    const buttons = KINDS.map((k) =>
      h(
        "button",
        {
          type: "button",
          class: "rp-b r-" + k,
          "aria-label": LABEL[k],
          "aria-pressed": String(current === k),
          "data-kind": k,
          onclick: () => {
            const mi = S.sel?.mi;
            react(k, kb);
            if (kb && mi != null)
              S.views[mi]?.bubble.focus({ preventScroll: true });
          },
        },
        icon(ICON[k]),
      ),
    );
    const el = h(
      "div",
      {
        class: "react-picker",
        role: "group",
        "aria-label": "React to these words",
      },
      buttons,
    );
    rootEl.append(el);
    picker = { el, kb };
    placePicker();
    if (kb)
      (buttons.find((b) => b.dataset.kind === current) ?? buttons[0])!.focus();
  }
  function closePicker() {
    picker?.el.remove();
    picker = null;
  }
  function clearSelection() {
    closePicker();
    if (!S.sel) return;
    S.sel = null;
    renderReactions();
  }
  function select(mi: number, anchor: number, focus = anchor) {
    S.sel = { mi, anchor, focus };
    renderReactions();
  }

  function headBottom() {
    const hd = rootEl.querySelector(".rhead");
    return hd ? hd.getBoundingClientRect().bottom : 0;
  }
  const viewOf = (target: EventTarget | null) => {
    const b =
      target instanceof Element ? target.closest(".bubble[tabindex]") : null;
    return b ? views().find((v) => v.bubble === b) : undefined;
  };
  on(doc, "keydown", (e: KeyboardEvent) => {
    if (S.screen !== "review") return;
    if (picker && picker.el.contains(e.target as Node)) {
      const bs = [...picker.el.querySelectorAll<HTMLElement>("button")],
        i = bs.indexOf(e.target as HTMLElement);
      if (e.key === "Escape") {
        e.preventDefault();
        const mi = S.sel?.mi;
        closePicker();
        if (mi != null) S.views[mi]?.bubble.focus({ preventScroll: true });
      } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        bs[
          (i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length
        ]?.focus();
      }
      return;
    }
    if (e.key === "Escape" && (picker || S.sel)) {
      e.preventDefault();
      clearSelection();
      return;
    }
    const v = viewOf(e.target);
    if (!v || e.target !== v.bubble || e.metaKey || e.ctrlKey || e.altKey)
      return;
    const n = v.tokens.length,
      here = S.sel?.mi === v.mi;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      closePicker();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      if (!here) select(v.mi, dir > 0 ? 0 : n - 1);
      else {
        const f = clamp(S.sel!.focus + dir, 0, n - 1);
        if (e.shiftKey) select(v.mi, S.sel!.anchor, f);
        else select(v.mi, f);
      }
      const [lo, hi] = selRange();
      v.tokens[S.sel!.focus]!.el.scrollIntoView({ block: "nearest" });
      announce(spanText(v, lo, hi));
      return;
    }
    const kind = KEY_KIND[e.key];
    if (e.key !== "Enter" && e.key !== " " && !kind) return;
    e.preventDefault();
    if (!here) select(v.mi, 0);
    if (kind) react(kind, true);
    else openPicker(true);
  });
  on(win, "scroll", () => raf(placePicker), { passive: true });
  on(win, "resize", () => raf(renderReactions));
  void doc.fonts?.ready.then(() => raf(renderReactions));

  return {
    clearSelection,
    closePicker,
    headBottom,
    openPicker,
    passages,
    reactionAt,
    renderReactions,
    select,
    selRange,
    spanText,
    tokensOf,
    views,
  };
}

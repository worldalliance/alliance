import type { Late, ReactionsCtx } from "./context.js";
import type { IconName } from "./runtime.js";
import {
  ReactionKind,
  type Line,
  type Piece,
  type Span,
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
const KEY_KIND: Partial<Record<string, ReactionKind>> = {
  "1": ReactionKind.Up,
  "2": ReactionKind.Down,
};
// A touch selection changes as its handles are dragged; the picker follows once it rests.
const SELECTION_REST_MS = 200,
  MARK_PX = 24,
  MARK_STACK_PX = 14;

type Box = { left: number; right: number; top: number; bottom: number };

export function createReactions(ctx: ReactionsCtx) {
  const {
    S,
    announce,
    changed,
    doc,
    h,
    icon,
    kindOf,
    later,
    cancel,
    marks,
    on,
    overlaps,
    piecesIn,
    raf,
    rootEl,
    setReaction,
    spanText,
    trimmed,
    views,
    win,
    within,
  } = ctx;
  const renderRank: Late["renderRank"] = (...args) =>
    ctx.late().renderRank(...args);
  const renderReactionList: Late["renderReactionList"] = (...args) =>
    ctx.late().renderReactionList(...args);

  // The keyboard's place in a reply: the word a selection started at, and the one it has reached.
  let cursor: { view: View; anchor: number; focus: number } | null = null;

  // A word's box is shorter than the line it sits on, so each line is its block's line-height, centred on its words.
  // Positions are from inside the bubble's border, where its absolutely placed markers start.
  function lines(v: View): Line[] {
    const out: Line[] = [];
    const base = v.bubble.getBoundingClientRect().top + v.bubble.clientTop;
    const heights = new Map<number, number>();
    v.tokens.forEach((tk, i) => {
      const r = tk.el.getBoundingClientRect();
      let lh = heights.get(tk.blk);
      if (lh == null) {
        lh = parseFloat(win.getComputedStyle(tk.el).lineHeight) || r.height;
        heights.set(tk.blk, lh);
      }
      const mid = (r.top + r.bottom) / 2 - base,
        half = Math.max(lh, r.height) / 2;
      const top = mid - half,
        bottom = mid + half,
        prev = out[out.length - 1];
      // Without layout (a hidden reply, or a test DOM) every rect is empty, so each block is one line.
      const wraps = r.height > 0 && top >= prev?.bottom - 2;
      if (prev && v.tokens[prev.last].blk === tk.blk && !wraps) {
        prev.last = i;
        prev.bottom = Math.max(prev.bottom, bottom);
      } else out.push({ first: i, last: i, top, bottom });
    });
    return out;
  }
  function apply(spans: Span[], kind: ReactionKind | null) {
    setReaction(spans, kind);
    changed();
    renderReactions();
    renderRank();
    const on = spans.map(spanText).join(" ");
    announce(
      kind ? `${LABEL[kind]} on: ${on}` : `Removed the reaction on: ${on}`,
    );
  }
  /** Picking the reaction the spans already have removes it. */
  const react = (spans: Span[], kind: ReactionKind) =>
    apply(spans, kindOf(spans) === kind ? null : kind);

  /** Where a span's text is on screen: a box for each stretch of a line. */
  function boxesOf(span: Span): Box[] {
    const v = S.views[span.mi];
    if (!v) return [];
    const boxes: Box[] = [];
    const range = doc.createRange();
    for (const p of piecesIn(v, span)) {
      const text = p.el.firstChild;
      if (p.atomic || !text) range.selectNodeContents(p.el);
      else {
        const [from, to] = within(p, span);
        range.setStart(text, from);
        range.setEnd(text, to);
      }
      // Wide code and tables scroll inside the reply, so only what they show is boxed.
      const frame = p.el.closest("pre,.md-table")?.getBoundingClientRect();
      for (const c of range.getClientRects()) {
        const left = Math.max(c.left, frame?.left ?? c.left);
        const right = Math.min(c.right, frame?.right ?? c.right);
        if (right <= left) continue;
        const prev = boxes[boxes.length - 1];
        if (
          prev &&
          Math.abs(prev.top - c.top) < 2 &&
          Math.abs(left - prev.right) < 2
        )
          prev.right = right;
        else boxes.push({ left, right, top: c.top, bottom: c.bottom });
      }
    }
    return boxes;
  }
  function renderReactions() {
    if (S.screen !== "review") return;
    const all = marks();
    for (const v of views()) {
      v.bubble
        .querySelectorAll(".react-mark,.hl-box")
        .forEach((e) => e.remove());
      for (const p of v.pieces) p.el.classList.remove("hl");
      if (v.bubble.closest("[hidden]")) continue;
      const at = v.bubble.getBoundingClientRect();
      const top0 = at.top + v.bubble.clientTop,
        left0 = at.left + v.bubble.clientLeft;
      const drawn: HTMLElement[] = [];
      const icons: { top: number; kind: ReactionKind }[] = [];
      for (const { span, kind } of all) {
        if (span.mi !== v.mi) continue;
        const boxes = boxesOf(span);
        for (const b of boxes)
          drawn.push(
            h("span", {
              class: "hl-box r-" + kind,
              style: `left:${b.left - left0}px;top:${b.top - top0}px;width:${b.right - b.left}px;height:${b.bottom - b.top}px`,
              "aria-hidden": "true",
            }),
          );
        const first = boxes[0];
        if (!first) continue;
        const top = (first.top + first.bottom) / 2 - top0 - MARK_PX / 2;
        const same = icons.filter((i) => Math.abs(i.top - top) < MARK_PX / 2);
        if (!same.some((i) => i.kind === kind))
          icons.push({ top: top + same.length * MARK_STACK_PX, kind });
      }
      // Changed together, after everything is measured, so a reply lays out once.
      for (const { span } of all)
        if (span.mi === v.mi)
          for (const p of piecesIn(v, span)) p.el.classList.add("hl");
      v.bubble.append(
        ...drawn,
        ...icons.map(({ top, kind }) =>
          h(
            "span",
            {
              class: "react-mark r-" + kind,
              style: `top:${top}px`,
              "aria-hidden": "true",
            },
            icon(ICON[kind]),
          ),
        ),
      );
    }
    renderReactionList();
  }

  let picker: {
    el: HTMLElement;
    spans: Span[];
    docked: boolean;
    native: boolean;
  } | null = null;
  function openPicker(
    spans: Span[],
    how: {
      keyboard?: boolean;
      docked?: boolean;
      /** Follows the platform's own selection, and closes with it. */
      native?: boolean;
    } = {},
  ) {
    closePicker();
    const current = kindOf(spans);
    const pick = (act: () => void) => {
      if (!how.keyboard) win.getSelection()?.removeAllRanges();
      closePicker(how.keyboard);
      act();
    };
    const buttons = KINDS.map((k) =>
      h(
        "button",
        {
          type: "button",
          class: "rp-b r-" + k,
          "aria-label": LABEL[k],
          "aria-pressed": String(current === k),
          "data-kind": k,
          onclick: () => pick(() => react(spans, k)),
        },
        icon(ICON[k]),
      ),
    );
    const el = h(
      "div",
      {
        class: "react-picker",
        role: "group",
        "aria-label": "React to this text",
        // Pressing a button would otherwise clear the selection before the button's click.
        onmousedown: (e) => e.preventDefault(),
      },
      buttons,
      current
        ? h(
            "button",
            {
              type: "button",
              class: "rp-x",
              onclick: () => pick(() => apply(spans, null)),
            },
            "Remove",
          )
        : null,
    );
    rootEl.append(el);
    picker = { el, spans, docked: !!how.docked, native: !!how.native };
    placePicker();
    if (how.keyboard)
      (buttons.find((b) => b.dataset.kind === current) ?? buttons[0]!).focus();
  }
  // Beside the words, or docked above the footer where the platform's own selection menu and handles need the room.
  function placePicker() {
    if (!picker) return;
    const { el, spans, docked } = picker;
    const root = rootEl.getBoundingClientRect();
    const foot = rootEl.querySelector(".kr-app .kr-foot");
    const floor =
      (foot?.getBoundingClientRect().top ?? root.bottom) - el.offsetHeight - 12;
    if (docked) {
      el.style.left = `${root.left + (root.width - el.offsetWidth) / 2}px`;
      el.style.top = `${floor}px`;
      return;
    }
    const at = spans[0] && boxesOf(spans[0])[0];
    if (!at) return;
    const head = rootEl.querySelector(".kr-app .rhead");
    const ceiling = head?.getBoundingClientRect().bottom ?? root.top;
    const above = at.top - el.offsetHeight - 8;
    el.style.top = `${Math.min(floor, Math.max(ceiling, above))}px`;
    el.style.left = `${Math.max(8, Math.min(at.left, root.right - el.offsetWidth - 8))}px`;
  }
  function closePicker(refocus = false) {
    if (!picker) return;
    const { el, spans } = picker;
    picker = null;
    el.remove();
    const at = spans[0];
    if (refocus && at) S.views[at.mi]?.bubble.focus({ preventScroll: true });
  }

  /** The text of the replies that the browser's own selection covers, reply by reply. */
  function selectedSpans(): Span[] {
    const sel = win.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return [];
    const range = sel.getRangeAt(0);
    const piece = doc.createRange();
    const selected = (p: Piece) => {
      piece.selectNodeContents(p.el);
      return (
        range.compareBoundaryPoints(Range.END_TO_START, piece) < 0 &&
        range.compareBoundaryPoints(Range.START_TO_END, piece) > 0
      );
    };
    return views().flatMap((v) => {
      if (!range.intersectsNode(v.bubble)) return [];
      const inside = v.pieces.filter(selected);
      const first = inside[0],
        last = inside[inside.length - 1];
      if (!first || !last) return [];
      const at = (p: Piece, node: Node, offset: number) =>
        !p.atomic && node === p.el.firstChild ? p.start + offset : null;
      const span = trimmed({
        mi: v.mi,
        start:
          at(first, range.startContainer, range.startOffset) ?? first.start,
        end: at(last, range.endContainer, range.endOffset) ?? last.end,
      });
      return span ? [span] : [];
    });
  }
  /** Selects from one word to another, as a drag over them would. */
  function selectWords(v: View, anchor: number, focus: number) {
    const range = doc.createRange();
    range.setStartBefore(v.tokens[Math.min(anchor, focus)]!.el);
    range.setEndAfter(v.tokens[Math.max(anchor, focus)]!.el);
    const sel = win.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }
  const viewOf = (target: EventTarget | null) => {
    const b =
      target instanceof Element ? target.closest(".bubble[tabindex]") : null;
    return b ? views().find((v) => v.bubble === b) : undefined;
  };
  /** The reaction on the text under an event. */
  function markedAt(v: View, target: EventTarget | null): Span | null {
    const p = v.pieces.find(
      (x) => target instanceof Node && x.el.contains(target),
    );
    if (!p) return null;
    const span = { mi: v.mi, start: p.start, end: p.end };
    return marks().find((m) => overlaps(m.span, span))?.span ?? null;
  }
  // A touch selects with the platform's own gesture and handles, which the picker then follows.
  let touching = false;
  // The arrow keys keep their usual meaning in a reply that a pointer, not Tab, put focus in.
  let byKeyboard = true;
  let onPicker = false;
  let resting: ReturnType<typeof later> | null = null;
  on(doc, "pointerdown", (e: PointerEvent) => {
    byKeyboard = false;
    cursor = null;
    touching = e.pointerType === "touch" || e.pointerType === "pen";
    onPicker = !!picker?.el.contains(e.target as Node);
    if (picker && !picker.native && !onPicker) closePicker();
  });
  on(doc, "selectionchange", () => {
    if (!touching || onPicker || S.screen !== "review") return;
    cancel(resting);
    resting = later(() => {
      const spans = selectedSpans();
      if (spans.length) openPicker(spans, { docked: true, native: true });
      else if (picker?.native) closePicker();
    }, SELECTION_REST_MS);
  });
  on(doc, "mouseup", (e: MouseEvent) => {
    if (touching || S.screen !== "review") return;
    if (picker?.el.contains(e.target as Node)) return;
    // The selection settles after the event that ends it.
    later(() => {
      const spans = selectedSpans();
      if (spans.length) openPicker(spans);
    }, 0);
  });
  on(doc, "keyup", (e: KeyboardEvent) => {
    if (S.screen !== "review" || byKeyboard || e.key !== "Shift") return;
    const spans = selectedSpans();
    if (spans.length) openPicker(spans);
  });
  on(rootEl, "click", (e: MouseEvent) => {
    const v = viewOf(e.target);
    if (!v || win.getSelection()?.isCollapsed === false) return;
    const marked = markedAt(v, e.target);
    if (marked) openPicker([marked], { docked: touching });
  });

  // Before the host sees it, since Escape may close what the host shows the tool in.
  on(
    win,
    "keydown",
    (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !picker) return;
      e.preventDefault();
      e.stopPropagation();
      closePicker(picker.el.contains(e.target as Node));
    },
    { capture: true },
  );
  on(doc, "keydown", (e: KeyboardEvent) => {
    if (S.screen !== "review") return;
    if (e.key === "Tab") byKeyboard = true;
    if (picker && picker.el.contains(e.target as Node)) {
      const bs = [...picker.el.querySelectorAll<HTMLElement>("button")],
        i = bs.indexOf(e.target as HTMLElement);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        bs[
          (i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length
        ]?.focus();
      }
      return;
    }
    const v = viewOf(e.target);
    if (!v || e.target !== v.bubble || e.metaKey || e.ctrlKey || e.altKey)
      return;
    if (!byKeyboard) return;
    const ls = lines(v);
    const last = v.tokens.length - 1;
    const at = cursor?.view === v ? cursor : null;
    const lineOf = (k: number) =>
      ls.findIndex((l) => k >= l.first && k <= l.last);
    const select = (anchor: number, focus: number) => {
      e.preventDefault();
      cursor = { view: v, anchor, focus };
      selectWords(v, anchor, focus);
      v.tokens[focus]!.el.scrollIntoView({ block: "nearest" });
      announce(selectedSpans().map(spanText).join(" "));
    };
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      const step = e.key === "ArrowDown" ? 1 : -1;
      const line =
        ls[
          at ? Math.min(ls.length - 1, Math.max(0, lineOf(at.focus) + step)) : 0
        ]!;
      if (e.shiftKey && at)
        select(at.anchor, line.last >= at.anchor ? line.last : line.first);
      else select(line.first, line.last);
      return;
    }
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const step = e.key === "ArrowRight" ? 1 : -1;
      const k = at ? Math.min(last, Math.max(0, at.focus + step)) : 0;
      select(e.shiftKey && at ? at.anchor : k, k);
      return;
    }
    const spans = selectedSpans();
    if (!spans.length) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker(spans, { keyboard: true });
      return;
    }
    const kind = KEY_KIND[e.key];
    if (kind) {
      e.preventDefault();
      react(spans, kind);
    }
  });
  on(
    doc,
    "scroll",
    (e) => {
      placePicker();
      // A wide block scrolled inside its reply.
      if (viewOf(e.target)) raf(renderReactions);
    },
    { passive: true, capture: true },
  );
  on(win, "resize", () => {
    closePicker();
    raf(renderReactions);
  });
  void doc.fonts?.ready.then(() => raf(renderReactions));

  return { closePicker, renderReactions };
}

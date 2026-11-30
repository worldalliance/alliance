import type { SelectionCtx } from "./context.js";
import type { TimerId } from "./runtime.js";

const LONG_PRESS_MS = 350,
  MOVE_PX = 8;

type Pointer = { mi: number; id: number; lastX: number; lastY: number };
/** A press on a word: a tap, or a sweep once a mouse moves or a finger holds still. */
type Press = Pointer & {
  handle?: undefined;
  dy?: undefined;
  t: number;
  x: number;
  y: number;
  mouse: boolean;
  moved: boolean;
  sweeping: boolean;
  timer: TimerId | null;
};
type HandleDrag = Pointer & {
  handle: "start" | "end";
  dy: number;
  sweeping?: undefined;
  timer?: undefined;
};

const targetEl = (e: Event) => (e.target instanceof Element ? e.target : null);

// Choosing words with a pointer: a tap selects a word, a mouse drag or a finger's long press sweeps across words,
// and the selection's handles stretch it. Letting go opens the picker.
export function createSelection(ctx: SelectionCtx) {
  const {
    S,
    cancel,
    clamp,
    clearSelection,
    closePicker,
    doc,
    headBottom,
    isDestroyed,
    later,
    on,
    openPicker,
    raf,
    reactionAt,
    renderReactions,
    rootEl,
    select,
    selRange,
    tokensOf,
  } = ctx;
  const win = ctx.win;

  // A tap on a word outside the selection stretches it to that word; on reacted words it selects that reaction.
  function onTap(mi: number, t: number) {
    const v = S.views[mi]!;
    if (S.sel?.mi === mi) {
      const [lo, hi] = selRange();
      if (t < lo || t > hi) {
        select(mi, t < lo ? hi : lo, t);
        openPicker(false);
        return;
      }
      if (lo === hi && t === lo) return;
    }
    const r = reactionAt(v, t);
    if (r) select(mi, ...tokensOf(v, r));
    else select(mi, t);
    openPicker(false);
  }

  let G: Press | HandleDrag | null = null;
  let dragEndedAt = 0;
  const tokenOf = (el: Element | null) => {
    const tk = el?.closest<HTMLElement>(".bubble.reactable .tk");
    return tk && rootEl.contains(tk)
      ? { mi: Number(tk.dataset.m), t: Number(tk.dataset.t) }
      : null;
  };
  on(doc, "pointerdown", (e: PointerEvent) => {
    if (S.screen !== "review" || e.button > 0) return;
    const target = targetEl(e);
    const handle = target?.closest<HTMLElement>(".handle");
    if (handle) {
      onHandleDown(e, handle.dataset.handle === "start" ? "start" : "end");
      return;
    }
    if (target?.closest(".react-picker")) return;
    const hit = tokenOf(target);
    if (!hit || !S.views[hit.mi]) {
      if (target && rootEl.contains(target)) clearSelection();
      else closePicker();
      return;
    }
    const press: Press = {
      ...hit,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      mouse: e.pointerType === "mouse",
      moved: false,
      sweeping: false,
      timer: null,
    };
    G = press;
    if (press.mouse) e.preventDefault();
    else
      press.timer = later(() => {
        if (G !== press || press.moved) return;
        press.sweeping = true;
        startSweep(press);
        try {
          navigator.vibrate?.(8);
        } catch {}
      }, LONG_PRESS_MS);
  });
  on(doc, "pointermove", (e: PointerEvent) => {
    if (!G || e.pointerId !== G.id) return;
    G.lastX = e.clientX;
    G.lastY = e.clientY;
    if (G.handle || G.sweeping) {
      updateDrag();
      return;
    }
    if (Math.hypot(e.clientX - G.x, e.clientY - G.y) > MOVE_PX) {
      if (G.mouse) {
        G.sweeping = true;
        startSweep(G);
        updateDrag();
      } else {
        G.moved = true;
        cancel(G.timer);
      }
    }
  });
  on(doc, "pointerup", (e: PointerEvent) => {
    if (!G || e.pointerId !== G.id) return;
    const g = G;
    cancel(g.timer);
    G = null;
    if (g.handle || g.sweeping) endDrag();
    else if (!g.moved) onTap(g.mi, g.t);
  });
  on(doc, "pointercancel", (e: PointerEvent) => {
    if (!G || e.pointerId !== G.id) return;
    const g = G;
    cancel(g.timer);
    G = null;
    if (g.handle || g.sweeping) endDrag();
  });
  on(
    doc,
    "touchmove",
    (e: TouchEvent) => {
      if (G && (G.sweeping || G.handle)) e.preventDefault();
    },
    { passive: false },
  );
  function startSweep(g: Press) {
    closePicker();
    select(g.mi, g.t);
    beginDragUI(g);
  }
  function onHandleDown(e: PointerEvent, which: "start" | "end") {
    if (!S.sel) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      targetEl(e)?.releasePointerCapture(e.pointerId);
    } catch {}
    closePicker();
    const [lo, hi] = selRange();
    const mi = S.sel.mi;
    S.sel = {
      mi,
      anchor: which === "start" ? hi : lo,
      focus: which === "start" ? lo : hi,
    };
    const r = S.views[mi]!.tokens[S.sel.focus]!.el.getBoundingClientRect();
    const drag: HandleDrag = {
      handle: which,
      mi,
      id: e.pointerId,
      dy: r.top + r.height / 2 - e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
    };
    G = drag;
    beginDragUI(drag);
  }
  // Near the top or bottom of the window, a drag scrolls the page so it can reach words out of view.
  function beginDragUI(g: Press | HandleDrag) {
    rootEl.classList.add("dragging");
    const loop = () => {
      if (isDestroyed() || G !== g || !(g.sweeping || g.handle)) return;
      const top = headBottom() + 40,
        bottom = win.innerHeight - 60;
      let d = 0;
      if (g.lastY < top) d = -Math.min(18, (top - g.lastY) / 3);
      else if (g.lastY > bottom) d = Math.min(18, (g.lastY - bottom) / 3);
      if (d) {
        win.scrollBy(0, d);
        updateDrag();
      }
      raf(loop);
    };
    raf(loop);
  }
  function endDrag() {
    dragEndedAt = Date.now();
    rootEl.classList.remove("dragging");
    if (S.sel) openPicker(false);
  }
  function tokenAt(x: number, y: number, mi: number) {
    const v = S.views[mi];
    if (!v) return null;
    const el = doc.elementFromPoint?.(x, y);
    const hit = tokenOf(el ?? null);
    if (hit?.mi === mi) return hit.t;
    const g = el?.closest<HTMLElement>(".gap");
    if (g && Number(g.dataset.m) === mi) {
      const k = Number(g.dataset.after);
      const fwd = S.sel && S.sel.focus >= S.sel.anchor;
      return clamp(fwd ? k : k + 1, 0, v.tokens.length - 1);
    }
    let best: number | null = null,
      bd = Infinity;
    v.tokens.forEach((tk, i) => {
      const r = tk.el.getBoundingClientRect();
      const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
      const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
      const d = dy * 4 + dx;
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  }
  function updateDrag() {
    if (!G || !S.sel) return;
    const t = tokenAt(G.lastX, G.lastY + (G.dy || 0), G.mi);
    if (t != null && t !== S.sel.focus) {
      S.sel.focus = t;
      renderReactions();
    }
  }
  // The click that ends a drag lands wherever the pointer stopped; it mustn't count as a click elsewhere.
  on(
    doc,
    "click",
    (e: MouseEvent) => {
      if (Date.now() - dragEndedAt < 400) e.stopPropagation();
    },
    true,
  );

  return {};
}

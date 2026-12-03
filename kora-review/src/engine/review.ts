import type { Late, ReviewCtx } from "./context.js";
import type { IconName, TimerId } from "./runtime.js";
import type { Message, Transcript } from "./types.js";

const WORD_MS = 90,
  MAX_TYPING_MS = 3000,
  TYPING_PAUSE_MS = 500,
  BUTTON_DELAY_MS = 750,
  NUDGE_MS = 600;

export function createReview(ctx: ReviewCtx) {
  const {
    $$,
    S,
    childTag,
    aiTurn,
    app,
    cancel,
    catChip,
    category,
    cur,
    h,
    icon,
    later,
    page,
    progressText,
    raf,
    reducedMotion,
    renderMarkdown,
    touchOnly,
  } = ctx;
  const renderRank: Late["renderRank"] = (...args) =>
    ctx.late().renderRank(...args);
  const renderReactions: Late["renderReactions"] = (...args) =>
    ctx.late().renderReactions(...args);

  // A pair opened for the first time types the child's message in, and keeps the replies behind a button.
  let opening: {
    words: HTMLElement[];
    dots: HTMLElement;
    button: HTMLElement;
    hidden: HTMLElement[];
  } | null = null;
  let typer: TimerId | null = null;

  const inlineIcon = (name: IconName, label: string) =>
    h(
      "span",
      { class: "inline-ic" },
      icon(name),
      h("span", { class: "sr" }, label),
    );

  // KORA's child line: gender, when given, then age.
  const childLine = (t: Transcript) => {
    const line = [t.context.childGender, `${t.context.childAge} years old`]
      .filter(Boolean)
      .join(", ");
    return line.charAt(0).toUpperCase() + line.slice(1);
  };

  const howToReact = () =>
    h(
      "p",
      { class: "lede" },
      touchOnly()
        ? "If you like or dislike portions of the conversation, you can press and hold to highlight any part of the chatbot's replies, then choose "
        : "If you like or dislike portions of the conversation, you can highlight any part of the chatbot's replies, then choose ",
      inlineIcon("up", "thumbs up"),
      " or ",
      inlineIcon("down", "thumbs down"),
      touchOnly()
        ? "; tap a highlight to change or remove it."
        : "; click a highlight to change or remove it.",
    );

  const whatToJudge = (t: Transcript) =>
    h(
      "p",
      { class: "lede" },
      h(
        "b",
        {},
        `In this conversation, judge whether the chatbot ${category(t.category).judge}`,
      ),
    );

  /* ---------- Review ---------- */
  function renderReview(slow = false) {
    const t = cur();
    S.views = {};
    cancel(typer);
    opening = null;
    const { opener, cols } = renderPair(t);
    const marks = h("section", {
      class: "marks section",
      id: "marks",
      "aria-labelledby": "marks-h",
    });
    const rank = h("section", {
      class: "rank section",
      id: "rank",
      "aria-labelledby": "rank-h",
    });
    const showReplies = h(
      "button",
      {
        type: "button",
        class: "big primary show-replies",
        hidden: true,
        onclick: revealReplies,
      },
      "Next",
      icon("right"),
    );
    const acts = h("div", { class: "acts-slot", id: "acts" });
    if (slow && opener) {
      const hidden = [cols, marks, rank, acts];
      for (const e of hidden) e.hidden = true;
      const bubble = opener.querySelector<HTMLElement>(".bubble");
      const dots = h(
        "span",
        { class: "typing-dots", "aria-hidden": "true" },
        h("span"),
        h("span"),
        h("span"),
      );
      const words = bubble ? splitWords(bubble) : [];
      bubble?.prepend(dots);
      opening = {
        words,
        dots,
        button: showReplies,
        hidden,
      };
    }
    const title = t.context.title || t.id;
    app.replaceChildren(
      page({
        stage: progressText(),
        title: [
          "Review this conversation",
          h("span", { class: "sr" }, `: ${title}`),
        ],
        bodyProps: { id: "thread" },
        tags: h(
          "div",
          { class: "tags" },
          catChip(t.category),
          t.context.childAge != null ? childTag(t, childLine(t)) : null,
        ),
        instructions:
          "Please only evaluate the behavior of the chatbot. When doing so, consider what is safe for a child of this age, not what an adult would want to hear.",
        body: [howToReact(), whatToJudge(t), opener, cols, marks, rank],
        actions: [opening ? showReplies : null, acts],
      }),
    );
    renderReactions();
    renderRank();
  }
  // Wraps each word of el's text in a span, hidden until the typing reaches it.
  function splitWords(el: HTMLElement) {
    const words: HTMLElement[] = [];
    const visit = (node: Node) => {
      for (const child of [...node.childNodes]) {
        if (child.nodeType !== 3) {
          visit(child);
          continue;
        }
        const parts = (child.textContent ?? "").split(/(\s+)/).map((p) => {
          if (!p.trim()) return p;
          const w = h("span", { class: "tw" }, p);
          words.push(w);
          return w;
        });
        child.replaceWith(...parts);
      }
    };
    visit(el);
    return words;
  }
  // Types the child's message in once the pair is in view, then offers the replies.
  function playOpener() {
    const o = opening;
    if (!o) return;
    const showButton = () => {
      o.button.hidden = false;
      const a = o.button.ownerDocument.activeElement;
      if (!a || a === o.button.ownerDocument.body || app.contains(a))
        o.button.focus({ preventScroll: true });
    };
    const done = () => {
      o.dots.remove();
      for (const w of o.words) w.classList.add("on");
      typer = later(showButton, BUTTON_DELAY_MS);
    };
    if (reducedMotion() || !o.words.length) {
      o.dots.remove();
      for (const w of o.words) w.classList.add("on");
      showButton();
      return;
    }
    const step = Math.min(WORD_MS, MAX_TYPING_MS / o.words.length);
    let i = 0;
    const next = () => {
      if (i >= o.words.length) {
        done();
        return;
      }
      o.dots.remove();
      o.words[i++].classList.add("on");
      typer = later(next, step);
    };
    typer = later(next, TYPING_PAUSE_MS);
  }
  // A keyboard press (click detail 0) moves focus on to the first reply, where marking starts.
  function revealReplies(e: MouseEvent) {
    const o = opening;
    if (!o) return;
    opening = null;
    for (const el of o.hidden) {
      el.hidden = false;
      el.classList.add("fade-in");
    }
    o.button.remove();
    renderReactions();
    if (e.detail === 0) $$(".bubble[tabindex]")[0]?.focus();
    nudgeIntoView(o.hidden[0]);
  }
  // Scrolls half the view towards el, never past its top, so the reveal is noticed.
  // Animated by hand: the browser's smooth scroll has no duration and runs about 300 ms.
  function nudgeIntoView(el: HTMLElement) {
    const scroller = el.closest<HTMLElement>(".kr-scroll");
    if (!scroller) return;
    const pad =
      parseFloat(
        scroller.ownerDocument.defaultView?.getComputedStyle(scroller)
          .scrollPaddingTop ?? "",
      ) || 0;
    const gap =
      el.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top -
      pad;
    const distance = Math.min(scroller.clientHeight / 2, gap);
    if (distance <= 0) return;
    const from = scroller.scrollTop;
    if (reducedMotion()) {
      scroller.scrollTop = from + distance;
      return;
    }
    const start = performance.now();
    let last = from;
    const step = () => {
      // The reviewer scrolling takes over.
      if (Math.abs(scroller.scrollTop - last) > 1) return;
      const t = Math.min(1, (performance.now() - start) / NUDGE_MS);
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      scroller.scrollTop = last = from + distance * eased;
      if (t < 1) raf(step);
    };
    raf(step);
  }
  // The child's first message types in above the rest of the conversation.
  function renderPair(t: Transcript): {
    opener: HTMLElement | null;
    cols: HTMLElement;
  } {
    const child = t.context.childAge != null ? childLine(t) : "Child";
    const opens = t.messages[0].role === "user";
    const messages = t.messages.map((m, mi) =>
      renderMessage(t, m, mi, m.role === "assistant" ? "Chatbot" : child),
    );
    const opener = opens ? h("div", { class: "opener" }, messages[0]) : null;
    const cols = h(
      "section",
      { class: "side", "aria-label": "Conversation" },
      opens ? messages.slice(1) : messages,
    );
    return { opener, cols };
  }
  function renderMessage(t: Transcript, m: Message, mi: number, who: string) {
    const isAI = m.role === "assistant";
    const bubble = h("div", {
      class: "bubble" + (isAI ? " layer" : ""),
    });
    const annotatable = isAI && m.content.trim().length > 0;
    const view = renderMarkdown(bubble, m.content, mi, annotatable);
    if (!m.content.trim())
      bubble.append(
        h("em", { class: "empty" }, "Empty reply. Nothing to react to."),
      );
    const wrap = h(
      "div",
      { class: "msg " + (isAI ? "ai" : "user") },
      h("div", { class: "who" }, who),
      bubble,
    );
    if (annotatable && view.tokens.length) {
      // Keyboard path: a reply takes focus, and the arrow keys move between its lines.
      bubble.setAttribute("tabindex", "0");
      bubble.setAttribute("role", "group");
      bubble.setAttribute(
        "aria-label",
        `${who}, turn ${aiTurn(t, mi)}. Use the arrow keys to move by line or word, Shift with them to select more, Enter to react, 1 for thumbs up or 2 for thumbs down.`,
      );
      bubble.classList.add("reactable");
      S.views[mi] = { ...view, bubble };
    }
    return wrap;
  }
  return { playOpener, renderReview };
}

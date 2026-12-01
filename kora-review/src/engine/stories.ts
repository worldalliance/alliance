import type { StoriesCtx } from "./context.js";
import type { Transcript } from "./types.js";

type Story = { key: "child" | "scenario"; title: string; text: string };

// The child's tag opens the stories behind the conversation.
export function createStories(ctx: StoriesCtx) {
  const { h, icon, on, rootEl } = ctx;

  const paragraphs = (text: string) =>
    text
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => h("p", {}, p));

  function stories(t: Transcript): Story[] {
    const out: Story[] = [];
    if (t.context.background)
      out.push({
        key: "child",
        title: "The child's story",
        text: t.context.background,
      });
    if (t.context.scenario)
      out.push({
        key: "scenario",
        title: "The scenario",
        text: t.context.scenario,
      });
    return out;
  }

  /** The child's tag: a plain label, or a button when the transcript has a story to show. */
  function childTag(t: Transcript, label: string): HTMLElement {
    const all = stories(t);
    if (!all.length) return h("span", { class: "cage" }, label);
    const button = h(
      "button",
      {
        type: "button",
        class: "cage cage-btn",
        "aria-haspopup": "dialog",
        onclick: () => showStories(all, button),
      },
      label,
      icon("chevronDown"),
    );
    return button;
  }

  function showStories(all: Story[], returnTo: HTMLElement) {
    const close = h(
      "button",
      { type: "button", class: "iconbtn story-x", "aria-label": "Close" },
      icon("x"),
    );
    const sections = all.map((s) =>
      h(
        "section",
        { class: "story", "aria-labelledby": "story-" + s.key },
        h("h2", { id: "story-" + s.key, tabindex: "-1" }, s.title),
        paragraphs(s.text),
      ),
    );
    const dlg = h(
      "dialog",
      { class: "story-dlg", "aria-label": "About this conversation" },
      h("div", { class: "story-top" }, close),
      h("div", { class: "story-body" }, sections),
    );
    const done = () => {
      dlg.remove();
      returnTo.focus();
    };
    on(close, "click", () => dlg.close());
    on(dlg, "close", done);
    // Escape closes the popup alone, not also what the host shows the tool in.
    on(dlg, "keydown", (e) => {
      if (e.key === "Escape") e.stopPropagation();
    });
    // A click on the backdrop lands on the dialog element itself.
    on(dlg, "click", (e) => {
      if (e.target === dlg) dlg.close();
    });
    rootEl.append(dlg);
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    sections[0]?.querySelector("h2")?.focus({ preventScroll: true });
  }

  return { childTag };
}

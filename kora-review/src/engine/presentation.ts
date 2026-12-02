import type { Late, PresentationCtx } from "./context.js";
import type { Kid, Props } from "./runtime.js";
import type { Screen } from "./types.js";

export function createPresentation(ctx: PresentationCtx) {
  const { S, canStop, catLabel, h, hueOf, icon, o, progressPercent } = ctx;
  const stopHere: Late["stopHere"] = () => ctx.late().stopHere();
  const STOPPABLE = new Set<Screen>(["review", "warning", "loading"]);

  function catChip(c: string) {
    return h(
      "span",
      { class: "chip", style: `--h:${hueOf(c)}` },
      h("span", { class: "dot", "aria-hidden": "true" }),
      catLabel(c),
    );
  }
  function header(stage: string) {
    const percent = progressPercent();
    return h(
      "header",
      { class: "rhead" },
      h(
        "div",
        { class: "wrap" },
        percent === null
          ? null
          : h(
              "div",
              {
                class: "bar",
                role: "progressbar",
                "aria-label": "Task progress",
                "aria-valuenow": percent,
                "aria-valuemin": 0,
                "aria-valuemax": 100,
              },
              h("div", { class: "bar-fill", style: `width:${percent}%` }),
            ),
        h(
          "div",
          { class: "rrow" },
          o.onClose
            ? h(
                "button",
                {
                  type: "button",
                  class: "iconbtn",
                  "aria-label": "Close task",
                  title: "Close task",
                  onclick: o.onClose,
                },
                icon("x"),
              )
            : null,
          o.onInfo
            ? h(
                "button",
                {
                  type: "button",
                  class: "iconbtn infobtn",
                  "aria-label": "About this project",
                  title: "About this project",
                  "data-kora-info": "",
                  onclick: o.onInfo,
                },
                icon("info"),
              )
            : null,
          h("span", { class: "prog" }, stage),
          canStop() && STOPPABLE.has(S.screen)
            ? h(
                "button",
                { type: "button", class: "link stop-here", onclick: stopHere },
                "Stop here",
              )
            : null,
          o.onWithdraw
            ? h(
                "button",
                {
                  type: "button",
                  class: "iconbtn withdraw",
                  "aria-label": "Withdraw from action",
                  title: "Withdraw from action",
                  onclick: o.onWithdraw,
                },
                icon("ellipsis"),
              )
            : null,
        ),
      ),
    );
  }
  /** One screen in the task forms' layout: progress, then title, instructions and content, with the actions in a fixed footer. */
  function page(params: {
    stage: string;
    title: Kid;
    /** Attributes for the title; by default it takes focus when the screen opens. */
    titleProps?: Props;
    tags?: Node;
    instructions?: Kid;
    body?: Kid;
    bodyProps?: Props;
    actions?: Kid;
    /** Given, the page is a form, whose submit button is among `actions`. */
    onSubmit?: (e: SubmitEvent) => void;
  }): HTMLElement {
    const parts = [
      header(params.stage),
      h(
        "div",
        { class: "kr-scroll" },
        h(
          "main",
          { ...params.bodyProps, class: "wrap kr-main" },
          h(
            "h1",
            {
              tabindex: "-1",
              "data-focus": "",
              ...params.titleProps,
              class: "title",
            },
            params.title,
          ),
          params.tags,
          params.instructions
            ? h("p", { class: "lede" }, params.instructions)
            : null,
          params.body,
        ),
      ),
      params.actions
        ? h(
            "footer",
            { class: "kr-foot" },
            h("div", { class: "wrap acts" }, params.actions),
          )
        : null,
    ];
    return params.onSubmit
      ? h(
          "form",
          { class: "kr-page", novalidate: true, onsubmit: params.onSubmit },
          parts,
        )
      : h("div", { class: "kr-page" }, parts);
  }
  function pairIdToggle(pairId: string) {
    const id = h("span", { class: "pair-id-text", hidden: true }, pairId);
    const toggle = h(
      "button",
      {
        type: "button",
        class: "pair-id-hash",
        "aria-label": "Conversation ID",
        "aria-expanded": "false",
        onclick: () => {
          id.hidden = !id.hidden;
          toggle.setAttribute("aria-expanded", String(!id.hidden));
        },
      },
      "#",
    );
    return h("span", { class: "pair-id" }, toggle, id);
  }

  return { catChip, page, pairIdToggle };
}

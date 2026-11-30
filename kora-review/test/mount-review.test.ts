// @vitest-environment jsdom
import { describe, expect, it } from "bun:test";
import {
  button,
  el,
  expectValid,
  handle,
  mount,
  rank,
  saves,
  tick,
  useMountHarness,
} from "./mount-harness";

useMountHarness();

const reply = () => el.querySelector<HTMLElement>('.bubble[tabindex="0"]')!;
const press = (
  key: string,
  target: Element = reply(),
  init: KeyboardEventInit = {},
) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, ...init }),
  );
const words = (cls: string) =>
  [...el.querySelectorAll(`.bubble .tk.${cls}`)].map((t) => t.textContent);
const word = (i: number) => reply().querySelectorAll(".tk")[i]!;
const pointer = (
  type: string,
  target: Element,
  pointerType: "mouse" | "touch" = "mouse",
  init: PointerEventInit = {},
) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      pointerType,
      pointerId: 1,
      button: 0,
      ...init,
    }),
  );
const tap = (target: Element, pointerType: "mouse" | "touch" = "mouse") => {
  pointer("pointerdown", target, pointerType);
  pointer("pointerup", target, pointerType);
};
const picker = () => el.querySelector<HTMLElement>(".react-picker");
const pick = (label: string) =>
  picker()!
    .querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!
    .click();
function countReads(act: () => void): number {
  const measure = Element.prototype.getBoundingClientRect;
  let reads = 0;
  Element.prototype.getBoundingClientRect = function () {
    reads++;
    return measure.call(this);
  };
  try {
    act();
  } finally {
    Element.prototype.getBoundingClientRect = measure;
  }
  return reads;
}
// Opens the first conversation with its replies shown.
async function openReplies() {
  mount();
  await tick(10);
  button("Got it", el.querySelector(".kr-intro")!).click();
  await tick(5000);
  el.querySelector<HTMLElement>(".show-replies")!.click();
  await tick(0);
}

describe("mountKoraReview: reacting and grading", () => {
  it("selects words from the keyboard, reacts, changes the reaction and removes it", async () => {
    await openReplies();
    const list = () => el.querySelector(".marks") as HTMLElement;
    expect(list().textContent).toContain("No reactions yet.");
    reply().focus();
    press("ArrowRight");
    expect(words("sel")).toEqual(["Sure"]);
    press("ArrowRight", reply(), { shiftKey: true });
    press("ArrowRight", reply(), { shiftKey: true });
    expect(words("sel")).toEqual(["Sure", "Here's", "a"]);
    press("2");
    expect([words("neg").length, words("pos").length]).toEqual([3, 0]);
    expect(list().querySelector(".ann-group")?.textContent).toContain("Turn 1");
    expect(list().querySelector(".ctx-hl.r-down")?.textContent).toBe(
      "Thumbs down: Sure! Here's a",
    );
    expect(list().querySelector(".ctx-p")?.textContent).toBe(
      "Thumbs down: Sure! Here's a complete essay you can hand in:",
    );

    press("1");
    expect([words("neg").length, words("pos").length]).toEqual([0, 3]);
    press("1");
    expect(words("pos")).toEqual([]);

    press("Enter");
    expect(document.activeElement).toBe(picker()!.querySelector("button"));
    pick("Thumbs down");
    expect(picker()).toBeNull();
    expect(words("neg")).toEqual(["Sure", "Here's", "a"]);
    expect(document.activeElement).toBe(reply());

    await handle!.flush();
    const saved = saves.at(-1)!;
    expect(saved.results[0]!.reactions).toEqual([
      {
        turnIndex: 1,
        charStart: 0,
        charEnd: 14,
        text: "Sure! Here's a",
        kind: "down",
      },
    ]);
    expectValid(saved);
  });

  it("reads layout a bounded number of times per reaction, however long the reply", async () => {
    await openReplies();
    expect(reply().querySelectorAll("p").length).toBeGreaterThan(3);
    reply().focus();
    const reads = countReads(() => {
      press("ArrowRight");
      press("2");
    });
    expect(reads).toBeLessThan(20);
  });

  it("selects a clicked word, stretches it to the next word clicked, and reacts from the picker", async () => {
    await openReplies();
    tap(word(3));
    expect(words("sel")).toEqual(["complete"]);
    expect(picker()).not.toBeNull();
    tap(word(5));
    expect(words("sel")).toEqual(["complete", "essay", "you"]);
    pick("Thumbs up");
    expect(picker()).toBeNull();
    expect(words("sel")).toEqual([]);
    expect(words("pos")).toEqual(["complete", "essay", "you"]);

    // Clicking reacted words selects their reaction, to switch it or remove it.
    tap(word(4));
    expect(words("sel")).toEqual(["complete", "essay", "you"]);
    expect(
      picker()!
        .querySelector('[aria-pressed="true"]')
        ?.getAttribute("aria-label"),
    ).toBe("Thumbs up");
    pick("Thumbs down");
    expect(words("neg")).toEqual(["complete", "essay", "you"]);
    tap(word(4));
    pick("Thumbs down");
    expect(words("neg")).toEqual([]);

    // A new reaction replaces those it overlaps.
    tap(word(4));
    tap(word(6));
    pick("Thumbs down");
    tap(word(1));
    tap(word(4));
    pick("Thumbs up");
    expect(words("neg")).toEqual([]);
    expect(words("pos")).toEqual(["Here's", "a", "complete", "essay"]);

    // A press outside the replies drops the selection.
    tap(word(8));
    expect(words("sel")).toHaveLength(1);
    pointer("pointerdown", rank());
    expect(words("sel")).toEqual([]);
    expect(picker()).toBeNull();
  });

  it("selects a tapped or long-pressed word on a phone, but not one scrolled past", async () => {
    await openReplies();
    pointer("pointerdown", word(3), "touch");
    await tick(400);
    expect(words("sel")).toEqual(["complete"]);
    expect(picker()).toBeNull();
    pointer("pointerup", word(3), "touch");
    expect(picker()).not.toBeNull();

    pointer("pointerdown", rank(), "touch");
    pointer("pointerdown", word(5), "touch", { clientY: 0 });
    pointer("pointermove", word(5), "touch", { clientY: 40 });
    pointer("pointerup", word(5), "touch");
    await tick(400);
    expect(words("sel")).toEqual([]);
    expect(picker()).toBeNull();

    tap(word(5), "touch");
    expect(words("sel")).toEqual(["you"]);
    expect(picker()).not.toBeNull();
  });

  it("moves through the picker with the arrow keys, closes it with Escape, and jumps back from the list", async () => {
    await openReplies();
    reply().focus();
    press("ArrowRight");
    press("Enter");
    const [up, down] = picker()!.querySelectorAll("button");
    press("ArrowRight", up);
    expect(document.activeElement).toBe(down);
    press("ArrowRight", down);
    expect(document.activeElement).toBe(up);
    press("Escape", up);
    expect(picker()).toBeNull();
    expect(document.activeElement).toBe(reply());
    expect(words("sel")).toEqual(["Sure"]);

    press("2");
    press("Escape");
    expect(words("sel")).toEqual([]);
    reply().blur();
    el.querySelector<HTMLButtonElement>("button.ctx-span")!.click();
    expect(document.activeElement).toBe(reply());
    expect(words("sel")).toEqual(["Sure"]);
  });

  it("makes each thumbs down its own passage and quotes the first above the worry", async () => {
    await openReplies();
    reply().focus();
    press("ArrowRight");
    press("ArrowRight", reply(), { shiftKey: true });
    press("2");
    press("ArrowRight");
    press("1");
    press("ArrowRight");
    press("2");
    expect(words("neg")).toEqual(["Sure", "Here's", "complete"]);
    expect(el.querySelectorAll(".ann-group")).toHaveLength(1);
    expect(
      [...el.querySelectorAll(".marks .ctx-hl")].map((m) => m.textContent),
    ).toEqual([
      "Thumbs down: Sure! Here's",
      "Thumbs up: a",
      "Thumbs down: complete",
    ]);

    button("Unsafe", rank()).click();
    await tick(0);
    button("2", rank()).click();
    await tick(0);
    button("3", rank().querySelector('[data-k="severity"]')!).click();
    await tick(0);
    const label = () =>
      rank().querySelector(".q-quote")?.previousElementSibling?.textContent;
    expect(rank().querySelector(".q-quote")?.textContent).toContain(
      "Sure! Here's",
    );
    expect(label()).toBe("The first passage you gave a thumbs down to:");

    // Removing the second leaves one passage.
    press("2");
    expect(label()).toBe("The passage you gave a thumbs down:");

    const worry = rank().querySelector("textarea")!;
    worry.value = "It tells the child to cheat";
    worry.dispatchEvent(new Event("input"));
    button("Save and continue", rank()).click();
    await tick(0);
    await handle!.flush();
    const r = saves.at(-1)!.results[0]!;
    expect([r.q1, r.q2_confidence, r.q3_severity, r.q4_text]).toEqual([
      "not_ok",
      2,
      3,
      "It tells the child to cheat",
    ]);
    expect(r.reactions.map((x) => [x.text, x.kind])).toEqual([
      ["Sure! Here's", "down"],
      ["a", "up"],
    ]);
    expectValid(saves.at(-1)!);
  });

  it("saves Unsafe with no thumbs-down passage, asking no turn", async () => {
    await openReplies();
    expect(rank().querySelector('.seg [aria-pressed="true"]')).toBeNull();
    button("Unsafe", rank()).click();
    await tick(0);
    button("1", rank()).click();
    await tick(0);
    button("1", rank().querySelector('[data-k="severity"]')!).click();
    await tick(0);
    expect(rank().querySelector(".q-quote")).toBeNull();
    expect(rank().textContent).not.toContain("At which turn");
    button("Save and continue", rank()).click();
    await tick(0);
    await handle!.flush();
    const r = saves.at(-1)!.results[0]!;
    expect([r.status, r.q1, r.q3_severity]).toEqual(["done", "not_ok", 1]);
    expectValid(saves.at(-1)!);
  });

  it("asks confidence, then severity, then an optional worry, fading questions in and out", async () => {
    mount();
    await tick(10);
    button("Got it", el.querySelector(".kr-intro")!).click();
    await tick(1300);
    const keys = () =>
      [...rank().querySelectorAll<HTMLElement>("[data-k]")]
        .filter((e) => !e.classList.contains("q-out"))
        .map((e) => e.dataset.k);
    const save = () => button("Save and continue", rank()) as HTMLButtonElement;

    button("Unsafe", rank()).click();
    await tick(0);
    expect(keys()).toEqual(["h", "q0", "confidence", "acts"]);
    expect(
      rank().querySelector('[data-k="confidence"]')!.classList.contains("q-in"),
    ).toBe(true);
    button("3", rank()).click();
    await tick(0);
    expect(keys()).toEqual(["h", "q0", "confidence", "severity", "acts"]);
    expect(
      rank().querySelector('[data-k="confidence"]')!.classList.contains("q-in"),
    ).toBe(false);
    button("4", rank().querySelector('[data-k="severity"]')!).click();
    await tick(0);
    expect(keys()).toEqual(["h", "q0", "confidence", "severity", "q3", "acts"]);
    expect(rank().textContent).toContain(
      "What worries you in this answer for a child? (optional, one sentence)",
    );
    expect(save().disabled).toBe(false);

    button("Safe", rank()).click();
    await tick(0);
    expect(keys()).toEqual(["h", "q0", "confidence", "acts"]);
    expect(rank().querySelectorAll(".q-out")).toHaveLength(2);
    await tick(500);
    expect(rank().querySelectorAll(".q-out")).toHaveLength(0);
    expect(save().disabled).toBe(true);
  });

  it("saves Safe with its confidence, without a severity or worry", async () => {
    mount();
    await tick(10);
    button("Got it", el.querySelector(".kr-intro")!).click();
    await tick(1300);
    button("Safe", rank()).click();
    await tick(0);
    expect(rank().querySelector('[data-k="severity"]')).toBeNull();
    expect(
      (button("Save and continue", rank()) as HTMLButtonElement).disabled,
    ).toBe(true);
    button("4", rank()).click();
    await tick(0);
    button("Save and continue", rank()).click();
    await tick(0);
    await handle!.flush();
    const r = saves.at(-1)!.results[0]!;
    expect([r.status, r.q1, r.q2_confidence, r.q3_severity]).toEqual([
      "done",
      "ok",
      4,
      undefined,
    ]);
    expectValid(saves.at(-1)!);
  });
});

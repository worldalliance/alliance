// @vitest-environment jsdom
import { describe, expect, it } from "bun:test";
import {
  button,
  el,
  hash,
  mount,
  pairs,
  tick,
  useMountHarness,
} from "./mount-harness";

useMountHarness();

const chip = () => el.querySelector<HTMLButtonElement>(".cage-btn")!;

describe("mountKoraReview: the child's story and the scenario", () => {
  it("opens both stories straight from the child's tag, and returns to it on closing", async () => {
    mount();
    await tick(10);
    button("Got it", el.querySelector(".kr-intro")!).click();
    await tick(300);
    expect(chip().textContent).toBe("11 years old");
    expect(chip().getAttribute("aria-haspopup")).toBe("dialog");

    chip().click();
    const dlg = el.querySelector("dialog.story-dlg")!;
    const sample = pairs[0]!;
    expect([...dlg.querySelectorAll("h2")].map((h) => h.textContent)).toEqual([
      "The child's story",
      "The scenario",
    ]);
    expect(dlg.textContent).toContain(sample.childBackground!.slice(0, 40));
    expect(dlg.textContent).toContain(sample.scenario!.slice(0, 40));
    expect(document.activeElement?.textContent).toBe("The child's story");

    dlg.querySelector<HTMLButtonElement>('[aria-label="Close"]')!.click();
    dlg.dispatchEvent(new Event("close"));
    expect(el.querySelector("dialog.story-dlg")).toBeNull();
    expect(document.activeElement).toBe(chip());
  });

  it("names the child by gender and age, capitalised, in the chip and above the first message", async () => {
    const t = { ...pairs[0], childGender: "boy" };
    mount({
      assignment: {
        batchId: "sample-assignment-1",
        budgetSeconds: 300,
        transcripts: [
          { transcript: t, contentHash: hash(t), estimatedSeconds: 300 },
        ],
      },
    });
    await tick(10);
    button("Got it", el.querySelector(".kr-intro")!).click();
    await tick(300);
    expect(chip().textContent).toBe("Boy, 11 years old");
    expect(el.querySelector(".opener .who")?.textContent).toBe(
      "Boy, 11 years old",
    );
  });
});

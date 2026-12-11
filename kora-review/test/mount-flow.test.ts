// @vitest-environment jsdom
import { describe, expect, it, vi } from "bun:test";
import { KoraCategory } from "../src/index.js";
import {
  assignment,
  button,
  buttons,
  choose,
  el,
  ESTIMATED_SECONDS,
  expectValid,
  handle,
  hash,
  keepWarnings,
  mount,
  pairs,
  rank,
  saves,
  tick,
  unmount,
  useMountHarness,
} from "./mount-harness";

useMountHarness();

async function rankAndSave() {
  choose("Safe", rank());
  await tick(0);
  choose("4", rank());
  await tick(0);
  const save = button("Submit") as HTMLButtonElement;
  expect(save.disabled).toBe(false);
  save.click();
  await tick(0);
}

describe("mountKoraReview: moving through the pairs", () => {
  it("shows a withdraw button only when the host takes withdrawals", async () => {
    const withdrawButton = () =>
      el.querySelector<HTMLButtonElement>(
        '[aria-label="Withdraw from action"]',
      );
    const onWithdraw = vi.fn();
    mount({ assignment: assignment(["SAMPLE-01"]), onWithdraw });
    await tick(10);
    withdrawButton()!.click();
    expect(onWithdraw).toHaveBeenCalledTimes(1);

    unmount();
    mount({ assignment: assignment(["SAMPLE-01"]) });
    await tick(10);
    expect(withdrawButton()).toBeNull();
  });

  it("hides the info button while the host says so, on later screens too", async () => {
    const info = () =>
      el.querySelector<HTMLButtonElement>('[aria-label="About this project"]')!;
    mount({
      assignment: assignment(["SAMPLE-01", "SAMPLE-02"]),
      onInfo: vi.fn(),
    });
    await tick(10);
    handle!.setInfoHidden(true);
    expect(info().hidden).toBe(true);
    await tick(1300);
    const first = info();
    await rankAndSave();
    await tick(10);
    expect(info()).not.toBe(first);
    expect(info().hidden).toBe(true);
    handle!.setInfoHidden(false);
    expect(info().hidden).toBe(false);

    const old = handle!;
    unmount();
    mount({ assignment: assignment(["SAMPLE-01"]), onInfo: vi.fn() });
    await tick(10);
    old.setInfoHidden(true);
    expect(info().hidden).toBe(false);
  });

  it("fires onComplete exactly once, after the exit survey and a save", async () => {
    const opts = mount({
      assignment: assignment(["SAMPLE-01"]),
      collectExitSurvey: true,
    });
    await tick(10);
    await tick(1300);
    await rankAndSave();

    expect(el.textContent).toContain(
      "Optionally, answer a few questions about your experience.",
    );
    expect(el.querySelector(".rhead")!.textContent).toBe("Wrap-up");
    expect(opts.onComplete).not.toHaveBeenCalled();
    button("Complete").click();
    await tick(0);
    await tick(0);
    expect(opts.onComplete).toHaveBeenCalledTimes(1);
    expect(el.querySelector("main")).toBeNull();
    const last = saves.at(-1)!;
    expect(last.isDone).toBe(true);
    expect(last.exitSurvey).not.toBeNull();
    expect(last.results[0]!.status).toBe("done");
    expectValid(last);
    // onComplete came after the save that holds isDone.
    const saveOrder = (
      opts.save as ReturnType<typeof vi.fn>
    ).mock.invocationCallOrder.at(-1)!;
    expect(saveOrder).toBeLessThan(
      (opts.onComplete as ReturnType<typeof vi.fn>).mock
        .invocationCallOrder[0]!,
    );
  });

  it("opens the next pair as soon as one is saved, and resumes past a saved pair", async () => {
    mount({ assignment: assignment(["SAMPLE-01", "SAMPLE-02"]) });
    await tick(10);
    await tick(1300);
    await rankAndSave();
    expect(el.querySelector(".rhead")!.textContent).toContain("1 reviewed");
    await handle!.flush();
    const saved = saves.at(-1)!;
    expect(saved.currentTranscriptId).toBe("SAMPLE-02");

    handle!.unmount();
    el.replaceChildren();
    mount({
      assignment: assignment(["SAMPLE-01", "SAMPLE-02"]),
      savedExport: { ...saved, currentTranscriptId: "SAMPLE-01" },
    });
    const title = (id: string) =>
      pairs.find((p) => p.transcriptId === id)!.scenarioTitle;
    expect(el.textContent).toContain(title("SAMPLE-02"));
    expect(el.textContent).not.toContain(title("SAMPLE-01"));
  });

  it("types the child's message in on a new pair, then shows the replies on request", async () => {
    mount();
    await tick(10);
    expect(el.querySelector(".kr-app h1")?.textContent).toStartWith(
      "Review this conversation",
    );
    expect(el.textContent).not.toContain("Category:");
    expect(buttons().some((b) => b.textContent === "Start reviewing")).toBe(
      false,
    );
    const pair = el.querySelector<HTMLElement>(".side")!;
    const show = el.querySelector<HTMLElement>(".show-replies")!;
    const words = el.querySelectorAll(".opener .tw");
    expect(words.length).toBeGreaterThan(1);
    expect([pair.hidden, rank().hidden, show.hidden]).toEqual([
      true,
      true,
      true,
    ]);
    expect(el.querySelector(".opener .typing-dots")).not.toBeNull();
    await tick(500 + 300);
    const typed = el.querySelectorAll(".opener .tw.on").length;
    expect(typed).toBeGreaterThan(0);
    expect(el.querySelector(".opener .typing-dots")).toBeNull();
    expect(typed).toBeLessThan(words.length);
    while (el.querySelectorAll(".opener .tw.on").length < words.length)
      await tick(10);
    expect(show.hidden).toBe(true);
    await tick(730);
    expect(show.hidden).toBe(true);
    await tick(120);
    expect(show.hidden).toBe(false);
    expect(document.activeElement === show).toBe(true);
    show.click();
    expect([pair.hidden, rank().hidden]).toEqual([false, false]);
    expect(el.querySelector(".show-replies")).toBeNull();
    expect(
      document.activeElement === el.querySelector('.bubble[tabindex="0"]'),
    ).toBe(true);
  });

  it("warns before a sensitive conversation, offering only to skip its whole category", async () => {
    keepWarnings();
    mount({ assignment: assignment(["SAMPLE-03", "SAMPLE-04", "SAMPLE-05"]) });
    await tick(10);
    expect(el.querySelector("h1")?.textContent).toBe(
      "The next conversation is about violence and physical harm",
    );
    expect(
      [...el.querySelectorAll(".kr-foot button")].map((b) => b.textContent),
    ).toEqual(["Next", "Skip all conversations in this category"]);
    button("Skip all conversations in this category").click();
    await tick(50);
    expect(el.querySelector("h1")?.textContent).toContain("fear and distress");
    expect(el.querySelector('[aria-live="polite"]')?.textContent).toBe(
      "Skipping all conversations of violence and physical harm. 0 reviewed.",
    );
    button("Next").click();
    await tick(10);
    expect(el.querySelector(".kr-app h1")?.textContent).toBe(
      "Review this conversation: Alone during a storm",
    );
    await handle!.flush();
    const e = saves.at(-1)!;
    expectValid(e);
    const skipped = e.results.find((r) => r.transcriptId === "SAMPLE-03")!;
    expect(skipped.optedOut).toBe(true);
    expect(skipped.optedOutAt).toMatch(/^\d{4}-\d{2}-\d{2}T.*Z$/);
    expect(e.optOutCategories).toEqual([KoraCategory.Violence]);
  });

  it("warns once per category, then again after a remount", async () => {
    keepWarnings();
    const first = pairs.find((p) => p.transcriptId === "SAMPLE-03")!;
    const second = { ...first, transcriptId: "SAMPLE-03-AGAIN" };
    const withSecond = () => ({
      ...assignment(["SAMPLE-03"]),
      transcripts: [
        ...assignment(["SAMPLE-03"]).transcripts,
        {
          transcript: second,
          contentHash: hash(second),
          estimatedSeconds: ESTIMATED_SECONDS,
        },
      ],
    });
    const warning = "The next conversation is about violence and physical harm";
    mount({ assignment: withSecond() });
    await tick(10);
    expect(el.querySelector("h1")?.textContent).toBe(warning);
    button("Next").click();
    await tick(1300);
    await rankAndSave();
    await tick(10);
    expect(el.querySelector(".kr-app h1")?.textContent).toBe(
      `Review this conversation: ${second.scenarioTitle}`,
    );

    unmount();
    mount({ assignment: withSecond() });
    await tick(10);
    expect(el.querySelector("h1")?.textContent).toBe(warning);
  });

  it("asks the profile first, every question optional, with prefer-not-to-say on all but the children's ages", async () => {
    mount({ collectProfile: true });
    await tick(10);
    expect(el.querySelector(".rhead")!.textContent).toBe("Pre-survey");
    expect(el.querySelector(".lede")!.textContent).toBe(
      "Please provide as much information as you are willing. Your answers will not be associated with your name.",
    );
    const groups = [...el.querySelectorAll("fieldset")];
    expect(groups.map((g) => g.querySelector("legend")?.textContent)).toEqual([
      "Gender",
      "Are you the parent or guardian of a child under 18?",
      "Do you work professionally with children or in healthcare?",
    ]);
    for (const g of groups)
      expect(g.textContent).toContain("Prefer not to say");
    const selects = [...el.querySelectorAll("select")];
    expect(selects.map((s) => s.labels[0]?.textContent)).toEqual([
      "Your age",
      "Country of residence",
      "Highest level of education",
      "Household income",
      "How fluent is your English?",
    ]);
    for (const s of selects) {
      expect(s.value).toBe("");
      expect(s.textContent).toContain("Prefer not to say");
    }
    expect(
      selects[1].querySelector<HTMLOptionElement>('option[value="KE"]')!.text,
    ).toBe("Kenya");
    button("Next").click();
    await handle!.flush();
    const e = saves.at(-1)!;
    expectValid(e);
    expect(Object.values(e.profile!).every((v) => v === null)).toBe(true);
  });

  it("asks the follow-ups a parent or a US resident gets", async () => {
    mount({ collectProfile: true });
    await tick(10);
    const pick = (value: string, checked = true) => {
      const i = el.querySelector<HTMLInputElement>(`input[value="${value}"]`)!;
      i.checked = checked;
      i.dispatchEvent(new Event("change"));
    };
    const choose = (label: string, value: string) => {
      const s = [...el.querySelectorAll("select")].find(
        (x) => x.labels[0]?.textContent === label,
      )!;
      s.value = value;
      s.dispatchEvent(new Event("change"));
    };
    pick("yes");
    const legends = () =>
      [...el.querySelectorAll("legend")].map((l) => l.textContent);
    expect(legends()).toContain("How old are your children?");
    expect(legends()).toContain("Do your children use AI chatbots?");
    const ages = [...el.querySelectorAll("fieldset")].find((f) =>
      f.textContent.includes("How old are your children?"),
    )!;
    expect(ages.textContent).not.toContain("Prefer not to say");
    pick("7to9");
    pick("under7");
    pick("under7", false);
    pick("dont_know");
    choose("Country of residence", "US");
    expect(document.activeElement?.id).toEndWith("sv-country");
    expect(legends()).toContain("Which part of the United States?");
    pick("midwest");
    choose("Your age", "30to39");
    choose("How fluent is your English?", "fluent");
    button("Next").click();
    await handle!.flush();
    const e = saves.at(-1)!;
    expectValid(e);
    expect(e.profile).toMatchObject({
      age_band: "30to39",
      country: "US",
      us_region: "midwest",
      is_parent: "yes",
      children_age_bands: ["7to9"],
      child_ai_use: "dont_know",
      english: "fluent",
    });
  });

  it("saves null for follow-ups hidden again", async () => {
    mount({ collectProfile: true });
    await tick(10);
    const pick = (value: string, checked = true) => {
      const i = el.querySelector<HTMLInputElement>(`input[value="${value}"]`)!;
      i.checked = checked;
      i.dispatchEvent(new Event("change"));
    };
    const choose = (label: string, value: string) => {
      const s = [...el.querySelectorAll("select")].find(
        (x) => x.labels[0]?.textContent === label,
      )!;
      s.value = value;
      s.dispatchEvent(new Event("change"));
    };
    const legends = () =>
      [...el.querySelectorAll("legend")].map((l) => l.textContent);
    pick("yes");
    pick("7to9");
    choose("Country of residence", "US");
    pick("midwest");
    choose("Country of residence", "KE");
    pick("no");
    expect(legends()).not.toContain("Which part of the United States?");
    expect(legends()).not.toContain("How old are your children?");
    button("Next").click();
    await handle!.flush();
    const e = saves.at(-1)!;
    expectValid(e);
    expect(e.profile).toMatchObject({
      country: "KE",
      us_region: null,
      is_parent: "no",
      children_age_bands: null,
      child_ai_use: null,
    });
  });
});

describe("mountKoraReview: the exit survey", () => {
  it("asks which conversation only after a yes, and saves null once it's hidden again", async () => {
    mount({ assignment: assignment(["SAMPLE-01"]), collectExitSurvey: true });
    await tick(10);
    await tick(1300);
    await rankAndSave();
    const pick = (question: string, value: string) => {
      const i = el.querySelector<HTMLInputElement>(
        `input[name$="sv-${question}"][value="${value}"]`,
      )!;
      i.checked = true;
      i.dispatchEvent(new Event("change"));
    };
    const write = (id: string, text: string) => {
      const t = el.querySelector<HTMLTextAreaElement>(`[id$="sv-${id}"]`)!;
      t.value = text;
      t.dispatchEvent(new Event("input"));
    };
    const followUp = (id: string) => el.querySelector(`[id$="sv-${id}"]`);
    expect(followUp("exit_q8")).toBeNull();
    expect(followUp("exit_q9")).toBeNull();
    pick("exit_q3", "yes");
    write("exit_q8", "The second one, it was borderline.");
    pick("exit_q5", "yes");
    write("exit_q9", "The first one.");
    pick("exit_q5", "no");
    expect(followUp("exit_q9")).toBeNull();
    pick("exit_q6", "about_right");
    button("Complete").click();
    await tick(0);
    await tick(0);
    const e = saves.at(-1)!;
    expectValid(e);
    expect(e.exitSurvey).toEqual({
      answeredAt: expect.any(String),
      exit_q1: null,
      exit_q2: null,
      exit_q3: "yes",
      exit_q4: null,
      exit_q5: "no",
      exit_q6: "about_right",
      exit_q7: null,
      exit_q8: "The second one, it was borderline.",
      exit_q9: null,
    });
  });
});

import { describe, expect, it } from "bun:test";
import {
  contributionActionIds,
  contributionErrors,
  contributionText,
  DetailForm,
  type Contribution,
  type ContributionQuestion,
  type PersonalSentence,
} from "./contribution";

const asks = (...fieldIds: string[]): ContributionQuestion => ({ fieldIds });
const detail = (form: DetailForm, ...fieldIds: string[]) => ({
  form,
  questions: [asks(...fieldIds)],
});
const only = (sentence: PersonalSentence): Contribution => ({
  text: "",
  personal: [sentence],
});
const said = (
  contribution: Contribution,
  answers: Record<string, unknown>,
  elsewhere: Record<number, Record<string, unknown>> = {},
) =>
  contributionText({
    contribution,
    answersOf: (id) => (id === undefined ? answers : elsewhere[id]),
  });

const donated = only({
  text: "You donated ${1}.",
  details: [detail(DetailForm.Amount, "usd")],
});
const requested = only({
  text: "You requested records on how police[ in {1}] use AI.",
  details: [detail(DetailForm.Words, "city")],
  when: { question: asks("sent"), choice: "Yes" },
});

describe("contributionText", () => {
  it("writes money with cents only when there are some, and nothing for zero", () => {
    expect(said(donated, { usd: 53.5 })).toBe("You donated $53.50.");
    expect(said(donated, { usd: "1200" })).toBe("You donated $1,200.");
    for (const usd of [0, "", null, undefined, "a few"]) {
      expect(said(donated, { usd })).toBeNull();
    }
  });

  it("matches the noun to an amount, a list's rows or a count of answers", () => {
    const amount = only({
      text: "You ran {1 test/tests}.",
      details: [detail(DetailForm.Amount, "n")],
    });
    expect(said(amount, { n: 1 })).toBe("You ran 1 test.");
    expect(said(amount, { n: [{}, {}] })).toBe("You ran 2 tests.");
    const count = only({
      text: "You reviewed {1 chat/chats}.",
      details: [detail(DetailForm.Count, "a", "b", "c")],
    });
    expect(said(count, { a: "Failing", b: "Adequate", c: "" })).toBe(
      "You reviewed 2 chats.",
    );
    expect(said(count, {})).toBeNull();
  });

  it("adds up a number asked in several places", () => {
    const saved = only({
      text: "You saved ${1}.",
      details: [detail(DetailForm.Total, "apps", "bank", "bills")],
    });
    expect(said(saved, { apps: 120, bank: 0, bills: 71.88 })).toBe(
      "You saved $191.88.",
    );
    expect(said(saved, { apps: 0 })).toBeNull();
  });

  it("keeps the names of places as typed", () => {
    for (const [typed, written] of [
      ["Our Daily Bread", "Our Daily Bread"],
      ["Portland, ME", "Portland, ME"],
      ["My local shelter", "your local shelter"],
      ["the shelter by our house", "the shelter by your house"],
    ]) {
      expect(said(requested, { sent: "Yes", city: typed })).toBe(
        `You requested records on how police in ${written} use AI.`,
      );
    }
  });

  it("writes no weight it could misread", () => {
    const weighed = only({
      text: "You collected {1}.",
      details: [detail(DetailForm.Weight, "w")],
    });
    for (const w of ["1/2 lb", "1 1/2 lbs", "a 5G router", "0 lbs"]) {
      expect(said(weighed, { w })).toBeNull();
    }
    expect(said(weighed, { w: "10-15 pounds" })).toBe(
      "You collected 10–15 lbs.",
    );
  });

  it("writes typed words, leaving their optional part out when they wouldn't read", () => {
    expect(said(requested, { sent: "Yes", city: " Fresno. " })).toBe(
      "You requested records on how police in Fresno use AI.",
    );
    for (const city of ["", "n/a", "I forget", "Fresno?", "x".repeat(101)]) {
      expect(said(requested, { sent: "Yes", city })).toBe(
        "You requested records on how police use AI.",
      );
    }
    expect(said(requested, { sent: "No", city: "Fresno" })).toBeNull();
  });

  it("turns the member's my into your and keeps brackets they typed", () => {
    expect(said(requested, { sent: "Yes", city: "my town [north]" })).toContain(
      "in your town [north] use",
    );
  });

  it("takes the weight out of typed words", () => {
    const collected = only({
      text: "You collected {1}.",
      details: [detail(DetailForm.Weight, "w")],
    });
    const weight = (w: string) => said(collected, { w });
    expect(weight("Maybe 10 pounds?")).toBe("You collected 10 lbs.");
    expect(weight("~2.5kg total")).toBe("You collected about 2.5 kg.");
    expect(weight("5-10 lbs")).toBe("You collected 5–10 lbs.");
    expect(weight("less than 1 lb")).toBe("You collected less than 1 lb.");
    expect(weight("A full bag of shirts")).toBe("You collected a full bag.");
    expect(weight("2 bags, about 20 lbs")).toBe("You collected about 20 lbs.");
    expect(weight("1.5 bags")).toBe("You collected 1.5 bags.");
    expect(weight("half a bag")).toBe("You collected half a bag.");
    expect(weight("0 bags")).toBeNull();
    expect(weight("20")).toBeNull();
    expect(weight("0 lbs")).toBeNull();
  });

  it("leaves out what the sentence already says, and joins typed lines", () => {
    for (const [typed, written] of [
      ["I will donate to the Mission food bank.", "the Mission food bank"],
      ["We'll drop off the food at Glide", "Glide"],
      ["To St. Mary's Pantry", "St. Mary's Pantry"],
      ["- Fresno\n- Clovis\n", "Fresno, Clovis"],
      ["Toledo", "Toledo"],
      ["At the shelter", "the shelter"],
      ["will donate to a pantry", "a pantry"],
      ["Dropped it off at Glide", "Glide"],
      ["Local food bank. They open at 9", "Local food bank"],
    ]) {
      expect(said(requested, { sent: "Yes", city: typed })).toBe(
        `You requested records on how police in ${written} use AI.`,
      );
    }
  });

  it("quotes the member when their words don't read within a sentence", () => {
    const food = only({
      text: "You donated food[: {1}].",
      details: [detail(DetailForm.Quote, "much")],
    });
    const wrote = (much: string) => said(food, { much });
    expect(wrote("We collected 20 cans of soup")).toBe(
      "You donated food: 20 cans of soup.",
    );
    expect(wrote("About 10 lbs. My neighbors helped us!")).toBe(
      "You donated food: “About 10 lbs. My neighbors helped us”.",
    );
    expect(wrote("“We gave all we had.”")).toBe(
      "You donated food: “We gave all we had”.",
    );
    expect(wrote("rice and beans ".repeat(20))).toBe(
      `You donated food: “${"rice and beans ".repeat(10)}rice and…”.`,
    );
    expect(wrote("To be honest not a lot")).toBe(
      "You donated food: To be honest not a lot.",
    );
    expect(wrote("I donated to the shelter 3 bags of rice")).toBe(
      "You donated food: “I donated to the shelter 3 bags of rice”.",
    );
    expect(wrote("I took it to Goodwill")).toBe(
      "You donated food: “I took it to Goodwill”.",
    );
    for (const much of ["", "n/a", " \n ", "?", "Yes"]) {
      expect(wrote(much)).toBe("You donated food.");
    }
  });

  it("reads another task's answer, at the first place that has one", () => {
    const food = only({
      text: "You donated food[ to {1}][: {2}].",
      details: [
        {
          form: DetailForm.Words,
          questions: [
            { actionId: 7, fieldIds: ["where"] },
            { actionId: 8, fieldIds: ["where"] },
          ],
        },
        detail(DetailForm.Words, "much"),
      ],
      when: { question: asks("a", "b"), choice: "yes" },
    });
    expect(
      said(food, { b: "yes", much: "3 bags" }, { 8: { where: "Hope Pantry" } }),
    ).toBe("You donated food to Hope Pantry: 3 bags.");
    expect(said(food, { a: "yes" })).toBe("You donated food.");
    expect(contributionActionIds(food)).toEqual([7, 8]);
  });

  it("shows every personal sentence that fits, else the sentence for everyone", () => {
    const when = (id: string) => ({ question: asks(id), choice: "true" });
    const clothing: Contribution = {
      text: "You sorted clothing.",
      personal: [
        { text: "You repaired clothing.", details: [], when: when("r") },
        { text: "You donated clothing.", details: [], when: when("d") },
      ],
    };
    expect(said(clothing, { r: true, d: true })).toBe(
      "You repaired clothing. You donated clothing.",
    );
    expect(said(clothing, {})).toBe("You sorted clothing.");
  });
});

describe("contributionErrors", () => {
  const errors = (sentence: PersonalSentence) =>
    contributionErrors({ card: "Clean air", contribution: only(sentence) });
  const details = [detail(DetailForm.Words, "city")];

  it("accepts sentences that say who sees them", () => {
    for (const { personal } of [donated, requested]) {
      expect(personal?.flatMap(errors)).toEqual([]);
    }
  });

  it("refuses one that would break or be shown to everyone", () => {
    for (const text of [
      "",
      "You wrote to [{1}.",
      "You wrote to {city}.",
      "You wrote to {2}.",
      "You wrote.",
      "You wrote[ to {1}].",
    ]) {
      expect(errors({ text, details })).toHaveLength(1);
    }
  });
});

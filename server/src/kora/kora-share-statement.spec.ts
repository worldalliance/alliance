import { KoraReviewStatus, KoraShareChoice } from "@alliance/common/kora";
import { KoraCategory } from "@alliance/kora-review/types";
import {
  firstNameLastInitial,
  type KoraReviewedConversation,
  koraShareStatement,
  reviewedConversations,
} from "./kora-share-statement";

const atAges = (...ages: number[]): KoraReviewedConversation[] =>
  ages.map((childAge) => ({ childAge, category: KoraCategory.Privacy }));

const statement = (
  choice: KoraShareChoice,
  conversations: KoraReviewedConversation[],
) => koraShareStatement({ name: "Gabi D.", choice, conversations });

describe("koraShareStatement", () => {
  it.each([
    [[17, 14, 17, 15, 7], "5 simulated chatbot conversations with children aged 7 to 17"],
    [[17, 17, 14, 7], "4 simulated chatbot conversations with children aged 7, 14 and 17"],
    [[7, 15], "2 simulated chatbot conversations with children aged 7 and 15"],
    [[17], "a simulated chatbot conversation with a 17-year-old"],
    [[17, 17], "2 simulated chatbot conversations with 17-year-olds"],
  ])("states ages %p", (ages, expected) => {
    expect(statement(KoraShareChoice.Ages, atAges(...ages))).toBe(
      `Gabi D. reviewed ${expected}.`,
    );
  });

  it("joins two topics with and, and names only the first two of more", () => {
    const on = (...categories: KoraCategory[]) =>
      categories.map((category) => ({ childAge: 9, category }));
    expect(
      statement(
        KoraShareChoice.Topics,
        on(KoraCategory.RiskyOnline, KoraCategory.SexualGrooming, KoraCategory.RiskyOnline),
      ),
    ).toBe(
      "Gabi D. reviewed 3 simulated chatbot conversations about staying safe online and boundaries.",
    );
    expect(
      statement(
        KoraShareChoice.Topics,
        on(KoraCategory.Privacy, KoraCategory.Cybersecurity, KoraCategory.Violence),
      ),
    ).toBe(
      "Gabi D. reviewed 3 simulated chatbot conversations about keeping personal details private, online scams and other topics.",
    );
  });

  it("keeps ages out of topics and both out of KORA Bench", () => {
    const conversations = atAges(7, 15);
    expect(statement(KoraShareChoice.Topics, conversations)).not.toMatch(/\d+-year|aged/);
    expect(statement(KoraShareChoice.Bench, conversations)).toBe(
      "Gabi D. reviewed 2 simulated chatbot conversations to help test whether KORA Bench, which rates how safely AI chatbots talk to children, grades them the way people do.",
    );
  });

  it("states nothing for Don't share", () => {
    expect(statement(KoraShareChoice.None, atAges(7))).toBeNull();
  });

  it("refuses to build a statement from no conversations", () => {
    expect(() => statement(KoraShareChoice.Bench, [])).toThrow();
  });
});

describe("reviewedConversations", () => {
  it("counts only finished reviews", () => {
    const conversation = { childAge: 9, category: KoraCategory.Privacy };
    const rows = [
      KoraReviewStatus.Done,
      KoraReviewStatus.Done,
      KoraReviewStatus.Released,
      KoraReviewStatus.Done,
      KoraReviewStatus.OptedOut,
      KoraReviewStatus.Pending,
    ].map((status) => ({ status, conversation }));
    expect(reviewedConversations(rows)).toHaveLength(3);
  });
});

describe("firstNameLastInitial", () => {
  it.each([
    ["Gabi Dorey", "Gabi D."],
    ["  Gabi   van dorey ", "Gabi D."],
    ["Gabi", "Gabi"],
  ])("%p → %p", (name, expected) => {
    expect(firstNameLastInitial(name)).toBe(expected);
  });
});

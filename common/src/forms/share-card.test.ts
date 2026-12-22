import { describe, expect, it } from "bun:test";
import { RadioDisplay } from "./action-cards";
import { formSchema, type FormSchema } from "./form-schema";
import { MemberStat } from "./member-stats";
import { DEFAULT_SHARE_CARD_BACKGROUNDS, type ShareCard } from "./share-card";
import { resolveShareCardText } from "./share-card-text";
import { shareCardErrors } from "./share-card-validate";

const card: ShareCard = {
  headline: "I completed #{done} tasks",
  callToAction: "Join me in 2027",
  projectFieldId: "favorite",
  backgrounds: DEFAULT_SHARE_CARD_BACKGROUNDS,
};

const schemaWith = (shareCard: ShareCard): FormSchema =>
  formSchema.parse({
    pages: [
      {
        id: "p1",
        fields: [
          {
            id: "favorite",
            type: "input",
            kind: "radio",
            label: "Favorite",
            display: RadioDisplay.ActionCards,
            favoriteButton: true,
            options: [{ label: "Clean air", value: "12" }],
          },
          { id: "why", type: "input", kind: "text", label: "Why" },
        ],
      },
    ],
    outputViews: [],
    variables: [
      {
        name: "done",
        inputs: {
          done: { kind: "memberStat", stat: MemberStat.TasksCompleted },
        },
        formula: "done",
      },
      {
        name: "elsewhere",
        inputs: { n: { kind: "sourceField", sourceFormId: 3, fieldId: "x" } },
        formula: "n",
      },
    ],
    shareCard,
  });

describe("shareCardErrors", () => {
  it("accepts stats variables and an update-cards question", () => {
    expect(shareCardErrors(schemaWith(card))).toEqual([]);
  });

  it("rejects variables the server can't resolve, unknown names and a plain question", () => {
    expect(
      shareCardErrors(
        schemaWith({
          ...card,
          caption: "#{elsewhere} and #{missing}",
          projectFieldId: "why",
        }),
      ),
    ).toEqual([
      "The share card can't use #{elsewhere}: only variables reading this form's answers or the member's stats can go on it",
      "The share card uses #{missing}, which isn't a variable",
      "The share card's project must come from an update-cards question with a favorite button",
    ]);
  });
});

describe("resolveShareCardText", () => {
  it("fills the texts from the member's stats, defaulting the project label", () => {
    const result = resolveShareCardText({
      schema: schemaWith({ ...card, caption: "with #{done} others" }),
      card: { ...card, caption: "with #{done} others" },
      answers: {},
      memberStats: {
        [MemberStat.TasksCompleted]: 13,
        [MemberStat.TasksAssigned]: 15,
        [MemberStat.CoParticipants]: 259,
      },
    });
    expect(result).toEqual({
      ok: true,
      value: {
        headline: "I completed 13 tasks",
        caption: "with 13 others",
        projectLabel: "My favorite project",
        callToAction: "Join me in 2027",
      },
    });
  });
});

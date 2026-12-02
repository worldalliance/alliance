import { formSchema } from "@alliance/common/forms/form-schema";
import { KoraCategory } from "@alliance/kora-review/types";
import { describe, expect, it } from "bun:test";
import { loadedFormResponseSnapshot } from "src/tasks/entities/formresponse.entity";
import {
  KORA_OUTPUT_VIEW_ID,
  koraOutputResponse,
  koraOutputSentence,
} from "./kora-action-output";

describe("koraOutputSentence", () => {
  it("counts the rated transcripts and names each topic once, in taxonomy order", () => {
    expect(
      koraOutputSentence({
        ratedCategories: [
          KoraCategory.Privacy,
          KoraCategory.SexualGrooming,
          KoraCategory.Cybersecurity,
        ],
      }),
    ).toBe(
      "I reviewed 3 transcripts about personal boundaries and online safety.",
    );
  });

  it("joins three or more topics as 'a, b and c'", () => {
    expect(
      koraOutputSentence({
        ratedCategories: [
          KoraCategory.Violence,
          KoraCategory.MentalHealth,
          KoraCategory.CognitiveAtrophy,
        ],
      }),
    ).toBe(
      "I reviewed 3 transcripts about physical safety, emotional wellbeing and healthy development.",
    );
  });

  it("says 'transcript' for one", () => {
    expect(
      koraOutputSentence({
        ratedCategories: [KoraCategory.Privacy],
      }),
    ).toBe("I reviewed 1 transcript about online safety.");
  });

  it("is null when nothing was rated", () => {
    expect(koraOutputSentence({ ratedCategories: [] })).toBeNull();
  });
});

describe("koraOutputResponse", () => {
  it("is a valid form schema whose one output view draws the sentence on the cards", () => {
    const response = koraOutputResponse("I reviewed 1 transcript.");
    const schema = formSchema.parse(
      loadedFormResponseSnapshot(response).schema,
    );
    expect(schema.outputViews).toHaveLength(1);
    expect(schema.outputViews[0].blocks).toMatchObject([
      { kind: "text", text: "I reviewed 1 transcript." },
    ]);
    expect(response.publicAnswers).toEqual({ [KORA_OUTPUT_VIEW_ID]: true });
  });
});

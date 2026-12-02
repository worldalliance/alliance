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
  it("counts the rated conversations and names each topic once, in taxonomy order", () => {
    expect(
      koraOutputSentence({
        name: "Sam",
        ratedCategories: [
          KoraCategory.Privacy,
          KoraCategory.SexualGrooming,
          KoraCategory.Cybersecurity,
        ],
      }),
    ).toBe(
      "Sam reviewed 3 simulated chatbot conversations about personal boundaries and online safety.",
    );
  });

  it("joins three or more topics as 'a, b and c'", () => {
    expect(
      koraOutputSentence({
        name: "Sam",
        ratedCategories: [
          KoraCategory.Violence,
          KoraCategory.MentalHealth,
          KoraCategory.CognitiveAtrophy,
        ],
      }),
    ).toBe(
      "Sam reviewed 3 simulated chatbot conversations about physical safety, emotional wellbeing and healthy development.",
    );
  });

  it("says 'conversation' for one", () => {
    expect(
      koraOutputSentence({
        name: "Sam",
        ratedCategories: [KoraCategory.Privacy],
      }),
    ).toBe(
      "Sam reviewed 1 simulated chatbot conversation about online safety.",
    );
  });

  it("is null when nothing was rated", () => {
    expect(koraOutputSentence({ name: "Sam", ratedCategories: [] })).toBeNull();
  });
});

describe("koraOutputResponse", () => {
  it("is a valid form schema whose one output view draws the sentence on the cards", () => {
    const response = koraOutputResponse("Sam reviewed 1 conversation.");
    const schema = formSchema.parse(
      loadedFormResponseSnapshot(response).schema,
    );
    expect(schema.outputViews).toHaveLength(1);
    expect(schema.outputViews[0].blocks).toMatchObject([
      { kind: "text", text: "Sam reviewed 1 conversation." },
    ]);
    expect(response.publicAnswers).toEqual({ [KORA_OUTPUT_VIEW_ID]: true });
  });
});

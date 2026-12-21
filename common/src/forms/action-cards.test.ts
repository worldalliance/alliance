import { describe, expect, it } from "bun:test";
import { actionCardIds, RadioDisplay } from "./action-cards";
import { formSchema, type RadioField } from "./form-schema";
import { validateFormSchema } from "./form-schema-validate";

const cards = (options: RadioField["options"]): RadioField => ({
  id: "favorite",
  type: "input",
  kind: "radio",
  label: "Your favorite project",
  display: RadioDisplay.ActionCards,
  options,
});

const errorsFor = (field: RadioField) =>
  validateFormSchema(
    formSchema.parse({
      pages: [{ id: "p1", fields: [field] }],
      outputViews: [],
    }),
  ).map(({ message }) => message);

describe("a radio field shown as action cards", () => {
  it("accepts options whose values are action ids", () => {
    const field = cards([
      { label: "Clean air", value: "12" },
      { label: "Fair pay", value: "40" },
    ]);
    expect(errorsFor(field)).toEqual([]);
    expect(actionCardIds(field)).toEqual([12, 40]);
  });

  it("rejects an option that isn't an action, and an empty set", () => {
    expect(errorsFor(cards([{ label: "Other", value: "other" }]))).toEqual([
      `Option "Other" isn't a task. Pick a task for each card`,
    ]);
    expect(errorsFor(cards([]))).toEqual([
      "Action cards need at least one task",
    ]);
  });

  it("rejects required cards with no favorite button to answer them", () => {
    const field = {
      ...cards([{ label: "Clean air", value: "12" }]),
      required: true,
    };
    expect(errorsFor(field)).toEqual([
      "Update cards without a favorite button have nothing to answer, so they can't be required",
    ]);
    expect(errorsFor({ ...field, favoriteButton: true })).toEqual([]);
  });

  it("leaves a plain radio's option values alone", () => {
    expect(
      errorsFor({
        ...cards([{ label: "Yes", value: "yes" }]),
        display: undefined,
      }),
    ).toEqual([]);
  });
});

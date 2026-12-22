import { describe, expect, it } from "bun:test";
import type { ListField, TextareaField } from "./form-schema";
import { formSchema } from "./form-schema";
import { validateFormSchema } from "./form-schema-validate";

const thanks: TextareaField = {
  id: "thanks",
  type: "input",
  kind: "textarea",
  label: "Thank your groupmates",
  postToGroupChat: true,
};

const schemaWith = (fields: (TextareaField | ListField)[]) =>
  formSchema.parse({ pages: [{ id: "p1", fields }], outputViews: [] });

describe("a textarea posting to the group chat", () => {
  it("is valid as a question of its own", () => {
    expect(validateFormSchema(schemaWith([thanks]))).toEqual([]);
  });

  it("is rejected inside a list", () => {
    const list: ListField = {
      id: "list",
      type: "input",
      kind: "list",
      label: "Notes",
      fields: [thanks],
    };
    expect(
      validateFormSchema(schemaWith([list])).map(({ message }) => message),
    ).toEqual([
      "A question in a list can't post to the group chat. Move it out of the list or turn off posting",
    ]);
  });
});

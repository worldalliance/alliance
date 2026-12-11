import { describe, expect, it } from "bun:test";
import { emptyTaskFormSchema } from "./empty-task-form-schema";
import { formSchema } from "./form-schema";
import {
  KoraIntroGap,
  koraIntroHasContent,
  koraIntroQuestions,
  koraIntroUnfilled,
} from "./kora-intro";

const schema = formSchema.parse({
  ...emptyTaskFormSchema(),
  pages: [
    {
      id: "intro",
      fields: [
        { type: "display", kind: "header", id: "h", text: "Learn about KORA" },
        { type: "input", kind: "textarea", id: "q1", label: "Age" },
      ],
    },
    {
      id: "questions-only",
      fields: [{ type: "input", kind: "textarea", id: "q2", label: null }],
    },
    { id: "empty", fields: [] },
  ],
});

describe("koraIntroHasContent", () => {
  it("counts display blocks, not questions or empty pages", () => {
    const rest = schema.pages.filter((page) => page.id !== "intro");
    expect(koraIntroHasContent(schema)).toBe(true);
    expect(koraIntroHasContent({ ...schema, pages: rest })).toBe(false);
    expect(koraIntroHasContent(emptyTaskFormSchema())).toBe(false);
  });
});

describe("koraIntroQuestions", () => {
  it("lists every question with its page number", () => {
    expect(koraIntroQuestions(schema)).toEqual([
      { pageNumber: 1, label: "Age" },
      { pageNumber: 2, label: null },
    ]);
  });
});

describe("koraIntroUnfilled", () => {
  it("lists blocks with variables or member data, not plain content or questions", () => {
    const unfilled = formSchema.parse({
      ...emptyTaskFormSchema(),
      pages: [
        {
          id: "a",
          fields: [
            { type: "display", kind: "header", id: "h", text: "Plain" },
            { type: "display", kind: "text", id: "t", text: "Hi #{name}" },
            {
              type: "input",
              kind: "textarea",
              id: "q",
              label: "Age #{name}",
            },
          ],
        },
        {
          id: "b",
          fields: [
            {
              type: "display",
              kind: "userLocation",
              id: "loc",
              title: "Your area",
            },
          ],
        },
      ],
    });
    expect(koraIntroUnfilled(unfilled)).toEqual([
      {
        pageNumber: 1,
        block: "Text Block: Hi #{name}",
        gap: KoraIntroGap.Variable,
      },
      {
        pageNumber: 2,
        block: "User Location Block: Your area",
        gap: KoraIntroGap.MemberData,
      },
    ]);
  });
});

import { describe, expect, it } from "bun:test";
import { emptyTaskFormSchema } from "./empty-task-form-schema";
import { formSchema } from "./form-schema";
import {
  koraIntroConditions,
  koraIntroFormPages,
  KoraIntroGap,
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

describe("koraIntroFormPages", () => {
  it("keeps each page's display blocks and drops pages with none", () => {
    expect(koraIntroFormPages(schema)).toEqual([
      {
        id: "intro",
        blocks: [
          {
            type: "display",
            kind: "header",
            id: "h",
            text: "Learn about KORA",
          },
        ],
      },
    ]);
  });

  it("finds no pages in a new task's form", () => {
    expect(koraIntroFormPages(emptyTaskFormSchema())).toEqual([]);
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

describe("koraIntroConditions", () => {
  it("lists conditioned pages and display blocks, not questions", () => {
    const rule = {
      conditions: { a: { kind: "equals", when: "f1", equals: "yes" } },
      formula: "a",
    };
    const conditioned = formSchema.parse({
      ...emptyTaskFormSchema(),
      pages: [
        {
          id: "a",
          visibleIfFormula: rule,
          fields: [{ type: "display", kind: "text", id: "t", text: "Hi" }],
        },
        {
          id: "b",
          fields: [
            {
              type: "display",
              kind: "header",
              id: "h",
              text: "For group A",
              visibleIfFormula: rule,
            },
            {
              type: "input",
              kind: "textarea",
              id: "q",
              label: "Age",
              visibleIfFormula: rule,
            },
          ],
        },
      ],
    });
    expect(koraIntroConditions(conditioned)).toEqual([
      { pageNumber: 1, block: null },
      { pageNumber: 2, block: "Header Block: For group A" },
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

import { describe, expect, it } from "bun:test";
import { emptyTaskFormSchema } from "./empty-task-form-schema";
import { formSchema } from "./form-schema";
import {
  KoraIntroGap,
  koraIntroHasContent,
  koraIntroQuestions,
  koraIntroUnfilled,
  koraReviewPageErrors,
  koraWrapUpHasQuestions,
  koraWrapUpSchema,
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

const header = (id: string) => ({
  type: "display" as const,
  kind: "header" as const,
  id,
  text: id,
});
const question = (id: string) => ({
  type: "input" as const,
  kind: "textarea" as const,
  id,
  label: id,
});

const withReview = formSchema.parse({
  ...emptyTaskFormSchema(),
  pages: [
    { id: "intro", fields: [header("welcome")] },
    { id: "review", koraReview: true, fields: [] },
    { id: "thanks", fields: [header("thanks")] },
    { id: "survey", fields: [question("how")] },
  ],
});

describe("a Kora review page", () => {
  it("splits the intro from the wrap-up", () => {
    expect(koraIntroQuestions(withReview)).toEqual([]);
    expect(koraIntroHasContent(withReview)).toBe(true);
    expect(koraWrapUpSchema(withReview).pages.map((page) => page.id)).toEqual([
      "thanks",
      "survey",
    ]);
  });

  it("refuses questions only before it", () => {
    const early = {
      ...withReview,
      pages: [{ id: "q", fields: [question("early")] }, ...withReview.pages],
    };
    expect(koraIntroQuestions(early)).toEqual([
      { pageNumber: 1, label: "early" },
    ]);
  });

  it("leaves intro-only forms with no wrap-up", () => {
    expect(koraWrapUpSchema(schema).pages).toEqual([]);
    expect(koraWrapUpHasQuestions(schema)).toBe(false);
  });

  it("needs a question in the wrap-up to replace the exit survey", () => {
    expect(koraWrapUpHasQuestions(withReview)).toBe(true);
    const thanksOnly = { ...withReview, pages: withReview.pages.slice(0, 3) };
    expect(koraWrapUpHasQuestions(thanksOnly)).toBe(false);
  });

  it("must be the only one, empty and unconditional", () => {
    expect(koraReviewPageErrors(withReview)).toEqual([]);
    const broken = formSchema.parse({
      ...emptyTaskFormSchema(),
      pages: [
        { id: "a", koraReview: true, fields: [header("h")] },
        { id: "b", koraReview: true, fields: [] },
        {
          id: "c",
          koraReview: true,
          fields: [],
          visibleIfFormula: { formula: "true", conditions: {} },
        },
      ],
    });
    expect(koraReviewPageErrors(broken).map((e) => e.blockId)).toEqual([
      "a",
      "b",
      "c",
    ]);
  });
});

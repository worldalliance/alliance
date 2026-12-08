import type { ActionTaskKind } from "../actionTask";
import type { DisplayBlock } from "./display-blocks";
import { elementInternalDescriptor } from "./element-descriptors";
import {
  isDisplayBlock,
  isQuestionField,
  type FormSchema,
} from "./form-schema";

/** Whether an action of this kind shows its task form as a view-only Kora intro, which can't hold questions. */
export const TASK_FORM_IS_KORA_INTRO: Record<`${ActionTaskKind}`, boolean> = {
  form: false,
  kora_review: true,
};

export type KoraIntroFormPage = { id: string; blocks: DisplayBlock[] };

/**
 * The pages of a Kora review action's task form that have display blocks, with
 * those blocks. When there are any, they are the action's intro in place of
 * the built-in pages.
 */
export const koraIntroFormPages = (schema: FormSchema): KoraIntroFormPage[] =>
  schema.pages.flatMap((page) => {
    const blocks = page.fields.filter(isDisplayBlock);
    return blocks.length > 0 ? [{ id: page.id, blocks }] : [];
  });

export type KoraIntroQuestion = { pageNumber: number; label: string | null };

/** The questions in a Kora review action's task form, which its view-only intro can't ask. */
export const koraIntroQuestions = (schema: FormSchema): KoraIntroQuestion[] =>
  schema.pages.flatMap((page, pageIndex) =>
    page.fields
      .filter(isQuestionField)
      .map((field) => ({ pageNumber: pageIndex + 1, label: field.label })),
  );

export type KoraIntroCondition = {
  pageNumber: number;
  /** The block's description, or null when the condition is the page's own. */
  block: string | null;
};

/** The pages and display blocks of a Kora review action's task form that have show/hide conditions, which its intro ignores. */
export const koraIntroConditions = (schema: FormSchema): KoraIntroCondition[] =>
  schema.pages.flatMap((page, pageIndex) => {
    const pageNumber = pageIndex + 1;
    return [
      ...(page.visibleIfFormula ? [{ pageNumber, block: null }] : []),
      ...page.fields
        .filter(isDisplayBlock)
        .filter((block) => block.visibleIfFormula)
        .map((block) => ({
          pageNumber,
          block: elementInternalDescriptor(block, {
            typeQualified: true,
            maxTextLength: 60,
          }),
        })),
    ];
  });

/** Why a Kora review action whose task form has questions can't launch. */
export const koraIntroQuestionsRefusal = (taskName: string): string =>
  `“${taskName}” is a Kora review task, and its task form has questions. Its intro can only show content, so remove the questions on the task’s Form tab before launching it.`;

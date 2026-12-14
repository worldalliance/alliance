import type { ActionTaskKind } from "../actionTask";
import type { DisplayBlock, DisplayKind } from "./display-blocks";
import { elementInternalDescriptor } from "./element-descriptors";
import {
  isDisplayBlock,
  isQuestionField,
  type FormSchema,
  type Page,
} from "./form-schema";
import type { FormSchemaValidationError } from "./form-schema-validate";
import {
  rewriteDisplayBlock,
  VARIABLE_TEXT_PATHS,
} from "./variable-interpolation";
import { textHasVariableReference } from "./variables";

/** Whether an action of this kind shows its task form as a view-only Kora intro, which can't hold questions. */
export const TASK_FORM_IS_KORA_INTRO: Record<`${ActionTaskKind}`, boolean> = {
  form: false,
  kora_review: true,
};

/** A Kora review action's task form split at its review page. With none, every page is intro. */
type KoraFormParts = { intro: Page[]; wrapUp: Page[] };

export const koraFormParts = (schema: FormSchema): KoraFormParts => {
  const review = schema.pages.findIndex((page) => page.koraReview);
  if (review === -1) return { intro: schema.pages, wrapUp: [] };
  return {
    intro: schema.pages.slice(0, review),
    wrapUp: schema.pages.slice(review + 1),
  };
};

/** Whether a Kora review action's task form has display blocks before its review, which make them the action's intro in place of the built-in pages. */
export const koraIntroHasContent = (schema: FormSchema): boolean =>
  koraFormParts(schema).intro.some((page) => page.fields.some(isDisplayBlock));

export type KoraIntroQuestion = { pageNumber: number; label: string | null };

/** The questions before a Kora review action's review, which its view-only intro can't ask. */
export const koraIntroQuestions = (schema: FormSchema): KoraIntroQuestion[] =>
  koraFormParts(schema).intro.flatMap((page, pageIndex) =>
    page.fields
      .filter(isQuestionField)
      .map((field) => ({ pageNumber: pageIndex + 1, label: field.label })),
  );

/** Whether a Kora review action's wrap-up asks anything, which replaces the review tool's built-in exit survey for members. */
export const koraWrapUpHasQuestions = (schema: FormSchema): boolean =>
  koraFormParts(schema).wrapUp.some((page) =>
    page.fields.some(isQuestionField),
  );

/** The task form narrowed to the wrap-up the member answers after the review. */
export const koraWrapUpSchema = (schema: FormSchema): FormSchema => ({
  ...schema,
  pages: koraFormParts(schema).wrapUp,
});

export const koraReviewPageErrors = (
  schema: FormSchema,
): FormSchemaValidationError[] => {
  const reviews = schema.pages.filter((page) => page.koraReview);
  return reviews.flatMap((page, index) => {
    const message =
      index > 0
        ? "A form can hold only one Kora review page"
        : page.fields.length > 0
          ? "The Kora review page can't hold elements"
          : page.visibleIfFormula
            ? "The Kora review page can't have show/hide conditions"
            : null;
    return message === null ? [] : [{ blockId: page.id, message }];
  });
};

const describeBlock = (block: DisplayBlock): string =>
  elementInternalDescriptor(block, { typeQualified: true, maxTextLength: 60 });

/** Why the intro shows a block differently from the task form. */
export enum KoraIntroGap {
  /** The intro computes no variables, so their references show as written. */
  Variable = "variable",
  /** The intro shows no previous answers or location, so the block is empty. */
  MemberData = "memberData",
}

const MEMBER_DATA_KINDS: Record<DisplayKind, boolean> = {
  header: false,
  text: false,
  quote: false,
  label: false,
  divider: false,
  spacer: false,
  html: false,
  images: false,
  video: false,
  biglink: false,
  copytext: false,
  previousAnswer: true,
  userLocation: true,
  chatTranscript: false,
  downloadApp: false,
  expertMessage: false,
  accordion: false,
};

const usesVariables = (block: DisplayBlock): boolean => {
  let found = false;
  rewriteDisplayBlock(
    block,
    (text) => {
      found ||= textHasVariableReference(text);
      return text;
    },
    VARIABLE_TEXT_PATHS,
  );
  return found;
};

const gapOf = (block: DisplayBlock): KoraIntroGap | null => {
  if (MEMBER_DATA_KINDS[block.kind]) return KoraIntroGap.MemberData;
  return usesVariables(block) ? KoraIntroGap.Variable : null;
};

export type KoraIntroUnfilled = {
  pageNumber: number;
  block: string;
  gap: KoraIntroGap;
};

/** The display blocks of a Kora review action's task form that need data its intro doesn't show. */
export const koraIntroUnfilled = (schema: FormSchema): KoraIntroUnfilled[] =>
  koraFormParts(schema).intro.flatMap((page, pageIndex) =>
    page.fields.filter(isDisplayBlock).flatMap((block) => {
      const gap = gapOf(block);
      return gap === null
        ? []
        : [{ pageNumber: pageIndex + 1, block: describeBlock(block), gap }];
    }),
  );

/** Why a Kora review action whose task form has questions before its review can't launch. */
export const koraIntroQuestionsRefusal = (taskName: string): string =>
  `“${taskName}” is a Kora review task, and its task form has questions before the Kora review. Its intro can only show content, so move the questions after the Kora review page or remove them on the task’s Form tab.`;

/** Why an action that isn't a Kora review, whose task form has a Kora review page, can't launch. */
export const koraReviewPageRefusal = (taskName: string): string =>
  `“${taskName}” isn’t a Kora review task, but its task form has a Kora review page. Remove that page on the task’s Form tab.`;

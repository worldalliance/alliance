import { z } from "zod";
import type { Assert, Equal } from "../types";
import { conversationExpertSchema } from "./expert-schema";
import { formGroupSchema } from "./form-groups";
import { rowConditionSchema } from "./row-list-schema";
import { visibleIfFormulaSchema } from "./visible-if-formula";

const baseContentFields = {
  visibleIfFormula: visibleIfFormulaSchema.optional(),
  width: z
    .union([z.literal("full"), z.literal("1/2"), z.literal("1/3")])
    .optional(),
};

const headerContentSchema = z.strictObject({
  ...baseContentFields,
  text: z.string(),
  level: z
    .union([
      z.literal(1),
      z.literal(2),
      z.literal(3),
      z.literal(4),
      z.literal(5),
      z.literal(6),
    ])
    .optional(),
});

const textContentSchema = z.strictObject({
  ...baseContentFields,
  text: z.string(),
});

const quoteContentSchema = z.strictObject({
  ...baseContentFields,
  text: z.string(),
  userId: z.number().optional(),
  userName: z.string().optional(),
  userProfilePicture: z.string().nullable().optional(),
});

const expertMessageContentSchema = z.strictObject({
  ...baseContentFields,
  expert: conversationExpertSchema.nullable(),
  text: z.string(),
});

const labelContentSchema = z.strictObject({
  ...baseContentFields,
  text: z.string(),
});

const dividerContentSchema = z.strictObject({
  ...baseContentFields,
  thickness: z.enum(["hairline", "thin", "medium", "thick"]).optional(),
});

const spacerContentSchema = z.strictObject({
  ...baseContentFields,
  size: z.enum(["xs", "sm", "md", "lg", "xl"]).optional(),
});

const htmlContentSchema = z.strictObject({
  ...baseContentFields,
  html: z.string(),
});

const imagesItemSchema = z.strictObject({
  /**
   * Stable identity for reordering in the editor, since `src` repeats when the
   * same image is added twice. Optional because blocks migrated from the old
   * `image` kind have none until the editor next writes them.
   */
  id: z.string().optional(),
  src: z.string(),
  alt: z.string().optional(),
  caption: z.string().optional(),
  fileName: z.string().optional(),
});
export type ImagesItem = z.infer<typeof imagesItemSchema>;

const imagesContentSchema = z.strictObject({
  ...baseContentFields,
  images: z.array(imagesItemSchema),
  downloadable: z.boolean().optional(),
});

const videoContentSchema = z.strictObject({
  ...baseContentFields,
  src: z.string(),
  videoId: z.number().optional(),
  caption: z.string().optional(),
});

const bigLinkIconSchema = z.enum([
  "messages-square",
  "file",
  "file-text",
  "file-check",
  "signature",
  "none",
]);
export type BigLinkIcon = z.infer<typeof bigLinkIconSchema>;

/** Any icon this build does not know, e.g. one a newer admin saved, renders as the default. */
export function bigLinkIconOrDefault(icon: string | undefined): BigLinkIcon {
  const parsed = bigLinkIconSchema.safeParse(icon);
  return parsed.success ? parsed.data : "messages-square";
}

export enum BigLinkColor {
  Grey = "grey",
  Green = "green",
}

export enum BigLinkAction {
  Open = "open",
  Copy = "copy",
}

const bigLinkContentSchema = z.strictObject({
  ...baseContentFields,
  text: z.string(),
  body: z.string().optional(),
  /** With `externalTargetId`, the target's base URL: where viewers without a code go. */
  url: z.string(),
  showUrl: z.boolean().optional(),
  icon: bigLinkIconSchema.optional(),
  color: z.enum(BigLinkColor).optional(),
  action: z.enum(BigLinkAction).optional(),
  /** Links each signed-in member to this external share target with their own code appended. */
  externalTargetId: z.number().int().positive().optional(),
});

export enum CopyTextFormat {
  Plain = "plain",
  Markdown = "markdown",
}

const copyTextContentSchema = z.strictObject({
  ...baseContentFields,
  text: z.string(),
  title: z.string().optional(),
  format: z.enum(CopyTextFormat).optional(),
});

const previousAnswerContentSchema = z.strictObject({
  ...baseContentFields,
  sourceFormId: z.number(),
  sourceFieldId: z.string(),
  title: z.string().optional(),
  visibleSubFieldIds: z.array(z.string()).optional(),
  emptyText: z.string().optional(),
  showLabel: z.boolean().default(true),
});

const userLocationContentSchema = z.strictObject({
  ...baseContentFields,
  title: z.string().optional(),
  emptyText: z.string().optional(),
});

const chatTranscriptMessageSchema = z.strictObject({
  side: z.enum(["left", "right"]),
  text: z.string(),
});
export type ChatTranscriptMessage = z.infer<typeof chatTranscriptMessageSchema>;

export type ChatTranscriptGroup = {
  side: ChatTranscriptMessage["side"];
  texts: string[];
};

/** Collapse a transcript into runs of consecutive same-side messages. */
export function groupChatTranscriptMessages(
  messages: ChatTranscriptMessage[],
): ChatTranscriptGroup[] {
  const groups: ChatTranscriptGroup[] = [];
  for (const message of messages) {
    const last = groups[groups.length - 1];
    if (last && last.side === message.side) {
      last.texts.push(message.text);
    } else {
      groups.push({ side: message.side, texts: [message.text] });
    }
  }
  return groups;
}

/** One unit of a chat transcript block's `size`, in pixels of card height. */
export const CHAT_TRANSCRIPT_SIZE_UNIT_PX = 100;

const chatTranscriptContentSchema = z.strictObject({
  ...baseContentFields,
  leftName: z.string().optional(),
  rightName: z.string().optional(),
  size: z.number().positive().optional(),
  messages: z.array(chatTranscriptMessageSchema),
});

const manualDisplayBlockContentSchema = z.union([
  headerContentSchema,
  textContentSchema,
  quoteContentSchema,
  labelContentSchema,
  dividerContentSchema,
  spacerContentSchema,
  htmlContentSchema,
  imagesContentSchema,
  videoContentSchema,
  bigLinkContentSchema,
  copyTextContentSchema,
  previousAnswerContentSchema,
  userLocationContentSchema,
  chatTranscriptContentSchema,
  expertMessageContentSchema,
]);
export type ManualDisplayBlockContent = z.infer<
  typeof manualDisplayBlockContentSchema
>;

const baseBlockFields = {
  type: z.literal("display"),
  id: z.string().optional(),
  manualPerUser: z.boolean().optional(),
  manualUserContent: z
    .record(z.string(), manualDisplayBlockContentSchema)
    .optional(),
  rowCondition: rowConditionSchema.optional(),
  group: formGroupSchema.optional(),
};

export const headerBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("header"),
  ...headerContentSchema.shape,
});
export type HeaderBlock = z.infer<typeof headerBlockSchema>;

export const textBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("text"),
  ...textContentSchema.shape,
});
export type TextBlock = z.infer<typeof textBlockSchema>;

export const quoteBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("quote"),
  ...quoteContentSchema.shape,
});
export type QuoteBlock = z.infer<typeof quoteBlockSchema>;

export const labelBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("label"),
  ...labelContentSchema.shape,
});
export type LabelBlock = z.infer<typeof labelBlockSchema>;

export const dividerBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("divider"),
  ...dividerContentSchema.shape,
});
export type DividerBlock = z.infer<typeof dividerBlockSchema>;

export const spacerBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("spacer"),
  ...spacerContentSchema.shape,
});
export type SpacerBlock = z.infer<typeof spacerBlockSchema>;

export const htmlBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("html"),
  ...htmlContentSchema.shape,
});
export type HtmlBlock = z.infer<typeof htmlBlockSchema>;

export const imagesBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("images"),
  ...imagesContentSchema.shape,
});
export type ImagesBlock = z.infer<typeof imagesBlockSchema>;

export const videoBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("video"),
  ...videoContentSchema.shape,
});
export type VideoBlock = z.infer<typeof videoBlockSchema>;

export const bigLinkBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("biglink"),
  ...bigLinkContentSchema.shape,
});
export type BigLinkBlock = z.infer<typeof bigLinkBlockSchema>;

export const copyTextBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("copytext"),
  ...copyTextContentSchema.shape,
});
export type CopyTextBlock = z.infer<typeof copyTextBlockSchema>;

const previousAnswerBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("previousAnswer"),
  ...previousAnswerContentSchema.shape,
});
export type PreviousAnswerBlock = z.infer<typeof previousAnswerBlockSchema>;

const userLocationBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("userLocation"),
  ...userLocationContentSchema.shape,
});
export type UserLocationBlock = z.infer<typeof userLocationBlockSchema>;

export const chatTranscriptBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("chatTranscript"),
  ...chatTranscriptContentSchema.shape,
});
export type ChatTranscriptBlock = z.infer<typeof chatTranscriptBlockSchema>;

export const downloadAppBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("downloadApp"),
  ...baseContentFields,
});
export type DownloadAppBlock = z.infer<typeof downloadAppBlockSchema>;

export const expertMessageBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("expertMessage"),
  ...expertMessageContentSchema.shape,
});
export type ExpertMessageBlock = z.infer<typeof expertMessageBlockSchema>;

// Per-viewer fields and the group are omitted rather than ignored, so a nested
// block cannot carry a visibility rule, a per-user override or a group that
// nothing evaluates.
const NESTED_OMITTED_FIELDS = {
  visibleIfFormula: true,
  manualPerUser: true,
  manualUserContent: true,
  rowCondition: true,
  group: true,
} as const;

export const nestedDisplayBlockSchema = z.discriminatedUnion("kind", [
  headerBlockSchema.omit(NESTED_OMITTED_FIELDS),
  textBlockSchema.omit(NESTED_OMITTED_FIELDS),
  quoteBlockSchema.omit(NESTED_OMITTED_FIELDS),
  labelBlockSchema.omit(NESTED_OMITTED_FIELDS),
  dividerBlockSchema.omit(NESTED_OMITTED_FIELDS),
  spacerBlockSchema.omit(NESTED_OMITTED_FIELDS),
  htmlBlockSchema.omit(NESTED_OMITTED_FIELDS),
  imagesBlockSchema.omit(NESTED_OMITTED_FIELDS),
  videoBlockSchema.omit(NESTED_OMITTED_FIELDS),
  bigLinkBlockSchema.omit(NESTED_OMITTED_FIELDS),
  copyTextBlockSchema.omit(NESTED_OMITTED_FIELDS),
  chatTranscriptBlockSchema.omit(NESTED_OMITTED_FIELDS),
  expertMessageBlockSchema.omit(NESTED_OMITTED_FIELDS),
]);
export type NestedDisplayBlock = z.infer<typeof nestedDisplayBlockSchema>;
export type NestedDisplayKind = NestedDisplayBlock["kind"];

export const NESTABLE_DISPLAY_KINDS = nestedDisplayBlockSchema.options.map(
  (option) => option.shape.kind.value,
);

const accordionSectionSchema = z.strictObject({
  id: z.string().optional(),
  title: z.string(),
  blocks: z.array(nestedDisplayBlockSchema),
});
export type AccordionSection = z.infer<typeof accordionSectionSchema>;

export const accordionBlockSchema = z.strictObject({
  ...baseBlockFields,
  kind: z.literal("accordion"),
  ...baseContentFields,
  sections: z.array(accordionSectionSchema),
  singleOpen: z.boolean().optional(),
});
export type AccordionBlock = z.infer<typeof accordionBlockSchema>;

export const displayBlockSchema = z.discriminatedUnion("kind", [
  headerBlockSchema,
  textBlockSchema,
  quoteBlockSchema,
  labelBlockSchema,
  dividerBlockSchema,
  spacerBlockSchema,
  htmlBlockSchema,
  imagesBlockSchema,
  videoBlockSchema,
  bigLinkBlockSchema,
  copyTextBlockSchema,
  previousAnswerBlockSchema,
  userLocationBlockSchema,
  chatTranscriptBlockSchema,
  expertMessageBlockSchema,
  accordionBlockSchema,
  downloadAppBlockSchema,
]);
export type DisplayBlock = z.infer<typeof displayBlockSchema>;
export type DisplayKind = DisplayBlock["kind"];

const _NESTABLE_BY_KIND = {
  header: true,
  text: true,
  quote: true,
  label: true,
  divider: true,
  spacer: true,
  html: true,
  images: true,
  video: true,
  biglink: true,
  copytext: true,
  chatTranscript: true,
  expertMessage: true,
  previousAnswer: false,
  userLocation: false,
  accordion: false,
  downloadApp: false,
} as const satisfies Record<DisplayKind, boolean>;

type OptedInNestableKind = {
  [K in keyof typeof _NESTABLE_BY_KIND]: (typeof _NESTABLE_BY_KIND)[K] extends true
    ? K
    : never;
}[keyof typeof _NESTABLE_BY_KIND];

type _nestableTypecheck = Assert<Equal<NestedDisplayKind, OptedInNestableKind>>;

export type ManualImportField = "text" | "html";

/**
 * For each display-block kind, the single string field that
 * "Import from clipboard" should write per-user content into.
 * `null` means the kind doesn't support clipboard import.
 */
export const MANUAL_IMPORT_FIELD_BY_KIND: Record<
  DisplayKind,
  ManualImportField | null
> = {
  header: "text",
  text: "text",
  label: "text",
  quote: "text",
  copytext: "text",
  html: "html",
  divider: null,
  spacer: null,
  images: null,
  video: null,
  biglink: null,
  previousAnswer: null,
  userLocation: null,
  chatTranscript: null,
  expertMessage: "text",
  accordion: null,
  downloadApp: null,
};

export const manualImportClipboardSchema = z
  .record(z.string(), z.string())
  .refine((v) => !Array.isArray(v), "Expected a JSON object, not an array.");
export type ManualImportClipboardPayload = z.infer<
  typeof manualImportClipboardSchema
>;

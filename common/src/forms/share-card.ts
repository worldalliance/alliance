import { z } from "zod";

/** The card's width and height in pixels: one square image for link previews and the app. */
export const SHARE_CARD_SIZE = 1200;

/** Photos bundled with the card renderer, each drawn under its background's tint. */
export enum ShareCardPhoto {
  Grass = "grass",
  Solar = "solar",
  Leaf = "leaf",
  Circuit = "circuit",
  Print = "print",
}

export const shareCardBackgroundSchema = z.strictObject({
  id: z.string(),
  photo: z.enum(ShareCardPhoto).optional(),
  /** Laid over the photo, or the whole background without one. Dark enough for white text. */
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});
export type ShareCardBackground = z.infer<typeof shareCardBackgroundSchema>;

/**
 * A square card the member shares from the completion screen, whose image is
 * also the shared link's preview. Its texts take `#{name}` variables.
 */
export const shareCardSchema = z.strictObject({
  /** Under the member's name. Text in `**` is drawn bright, the rest muted. */
  headline: z.string(),
  /** Beside the faces of members who acted alongside the member; `**` as in `headline`. */
  caption: z.string().optional(),
  /** An update-cards question whose answer is the project the card shows. */
  projectFieldId: z.string().optional(),
  projectLabel: z.string().optional(),
  callToAction: z.string(),
  backgrounds: z.array(shareCardBackgroundSchema).min(1),
});
export type ShareCard = z.infer<typeof shareCardSchema>;

export const DEFAULT_PROJECT_LABEL = "My favorite project";

export const DEFAULT_SHARE_CARD_BACKGROUNDS: ShareCardBackground[] = [
  { id: "grass", photo: ShareCardPhoto.Grass, color: "#173d17" },
  { id: "solar", photo: ShareCardPhoto.Solar, color: "#13213f" },
  { id: "leaf", photo: ShareCardPhoto.Leaf, color: "#0f3322" },
  { id: "circuit", photo: ShareCardPhoto.Circuit, color: "#1d3b17" },
  { id: "print", photo: ShareCardPhoto.Print, color: "#14244a" },
];

export const shareCardTexts = (card: ShareCard): string[] => [
  card.headline,
  card.caption ?? "",
  card.projectLabel ?? "",
  card.callToAction,
];

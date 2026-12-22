import type { DisplayOnlySchema } from "./forms/display-only-schema";

export enum CoverKind {
  Image = "image",
  Video = "video",
}

export type UpdateCover =
  | { kind: CoverKind.Image; src: string; alt: string }
  /** `videoId` is absent for a video with no stored poster. */
  | { kind: CoverKind.Video; src: string; alt: string; videoId?: number };

/** The update's card image alone; else its body's videos, then its images; else its project's cover image. */
export function updateCovers(params: {
  cardImage: string | null;
  schema: DisplayOnlySchema | null;
  actionImage: string | null | undefined;
}): UpdateCover[] {
  if (params.cardImage) return [imageCover(params.cardImage)];
  const bodyImages = (params.schema?.blocks ?? [])
    .flatMap((block) => (block.kind === "images" ? block.images : []))
    .map((image) => imageCover(image.src, image.alt));
  const seen = new Set<string>();
  const covers = [...bodyVideos(params.schema), ...bodyImages].filter(
    (cover) => !seen.has(cover.src) && seen.add(cover.src),
  );
  if (covers.length > 0) return covers;
  return params.actionImage ? [imageCover(params.actionImage)] : [];
}

function imageCover(src: string, alt = ""): UpdateCover {
  return { kind: CoverKind.Image, src, alt };
}

function bodyVideos(schema: DisplayOnlySchema | null): UpdateCover[] {
  return (schema?.blocks ?? [])
    .flatMap((block) =>
      block.kind === "accordion"
        ? block.sections.flatMap((section) => section.blocks)
        : [block],
    )
    .filter((block) => block.kind === "video")
    .filter(({ src, videoId }) => src || videoId !== undefined)
    .map(({ src, videoId, caption }) => ({
      kind: CoverKind.Video,
      src: src || `videos/${videoId}`,
      alt: caption ? `Video: ${caption}` : "Video",
      ...(videoId !== undefined && { videoId }),
    }));
}

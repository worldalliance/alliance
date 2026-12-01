import {
  readDisplayOnlySchema,
  type DisplayOnlySchema,
} from "@alliance/common/forms/display-only-schema";
import { echoesStoredKey, resolveUploadSrc } from "@alliance/common/image-src";
import { videoPosterUrl } from "@alliance/common/video-src";
import { uniqBy } from "es-toolkit";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString } from "mdast-util-to-string";
import { useMemo, useState } from "react";
import type { ActionUpdateDto } from "../client";

export enum CoverKind {
  Image = "image",
  Video = "video",
}

export type UpdateCover =
  | { kind: CoverKind.Image; src: string; alt: string }
  /** `videoId` is absent for a video with no stored poster. */
  | { kind: CoverKind.Video; src: string; alt: string; videoId?: number };

/** The update's card image, then its body's videos, then its images; else its project's cover image. */
export function updateCovers(params: {
  cardImage: string | null;
  schema: DisplayOnlySchema | null;
  actionImage: string | null | undefined;
}): UpdateCover[] {
  const { cardImage } = params;
  const bodyImages = (params.schema?.blocks ?? [])
    .flatMap((block) => (block.kind === "images" ? block.images : []))
    .filter(
      (image) =>
        !cardImage || !echoesStoredKey({ next: cardImage, stored: image.src }),
    )
    .map((image) => imageCover(image.src, image.alt));
  const covers = uniqBy(
    [
      ...(cardImage ? [imageCover(cardImage)] : []),
      ...bodyVideos(params.schema),
      ...bodyImages,
    ],
    (cover) => cover.src,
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

/** The image a cover's tile shows; null for a video with no poster. */
export function coverImageUrl({
  cover,
  apiUrl,
}: {
  cover: UpdateCover;
  apiUrl: string;
}): string | null {
  switch (cover.kind) {
    case CoverKind.Image:
      return resolveUploadSrc({ src: cover.src, apiUrl });
    case CoverKind.Video:
      return cover.videoId === undefined
        ? null
        : videoPosterUrl({ videoId: cover.videoId, apiUrl });
    default:
      throw new Error(`unknown cover: ${cover satisfies never}`);
  }
}

/** Centres lucide's play triangle, which its own box holds off centre. */
export const PLAY_MARKER_VIEW_BOX = "1 0 24 24";

const MOSAIC_TILES = 3;

/** The photos a card's mosaic shows, and how many more the last tile counts. */
export function updateMosaic(covers: UpdateCover[]): {
  tiles: UpdateCover[];
  hiddenCount: number;
} {
  return {
    tiles: covers.slice(0, MOSAIC_TILES),
    hiddenCount: Math.max(0, covers.length - MOSAIC_TILES),
  };
}

/** "N members participated", or null when no count is known or nobody has. */
export function participatedLabel(count: number | undefined): string | null {
  if (!count) return null;
  return `${count.toLocaleString("en-US")} ${count === 1 ? "member" : "members"} participated`;
}

const LEAF_BLOCKS = new Set(["paragraph", "heading", "code", "tableCell"]);

type MarkdownNode = { type: string; children?: MarkdownNode[] };

function plainText(node: MarkdownNode): string[] {
  if (LEAF_BLOCKS.has(node.type)) return [toString(node)];
  return node.children?.flatMap(plainText) ?? [];
}

/** The update's first text block as plain text, for a short preview. */
export function updateExcerpt(schema: DisplayOnlySchema | null): string | null {
  for (const block of schema?.blocks ?? []) {
    if (block.kind === "text") {
      const text = plainText(fromMarkdown(block.text))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      if (text) return text;
    }
  }
  return null;
}

/**
 * What an update's card shows besides its title: mosaic photos, excerpt and
 * participation label. A photo reported through `markFailed` drops out of the
 * mosaic; a video keeps its tile without a poster.
 */
export function useUpdateCardContent(
  update: Pick<
    ActionUpdateDto,
    "cardImage" | "schema" | "actionImage" | "actionUsersCompleted"
  >,
) {
  const { covers, excerpt } = useMemo(() => {
    const schema = readDisplayOnlySchema(update.schema);
    return {
      covers: updateCovers({
        cardImage: update.cardImage,
        schema,
        actionImage: update.actionImage,
      }),
      excerpt: updateExcerpt(schema),
    };
  }, [update.cardImage, update.schema, update.actionImage]);
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());
  const shown = covers.flatMap((cover): UpdateCover[] => {
    if (!failed.has(cover.src)) return [cover];
    switch (cover.kind) {
      case CoverKind.Image:
        return [];
      case CoverKind.Video:
        return [{ ...cover, videoId: undefined }];
      default:
        throw new Error(`unknown cover: ${cover satisfies never}`);
    }
  });
  return {
    ...updateMosaic(shown),
    excerpt,
    participated: participatedLabel(update.actionUsersCompleted),
    markFailed: (src: string) => setFailed((prev) => new Set(prev).add(src)),
  };
}

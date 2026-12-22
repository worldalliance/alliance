import { expect, it } from "bun:test";
import type { DisplayOnlySchema } from "./forms/display-only-schema";
import { CoverKind, updateCovers, type UpdateCover } from "./update-covers";

const image = (src: string, alt = ""): UpdateCover => ({
  kind: CoverKind.Image,
  src,
  alt,
});

const schema: DisplayOnlySchema = {
  blocks: [
    { type: "display", kind: "header", text: "Results" },
    { type: "display", kind: "text", text: "" },
    {
      type: "display",
      kind: "text",
      text: "We **planted** [400 trees](https://example.org)\nacross   the city.\n\nMost planted:\n- Oaks\n- Elms",
    },
    {
      type: "display",
      kind: "images",
      images: [{ src: "uploads/a.jpg", alt: "Volunteers" }, { src: "b.jpg" }],
    },
  ],
};

it("lists the card image alone, else the update's images, else its project's image", () => {
  expect(
    updateCovers({ cardImage: "card.jpg", schema, actionImage: "project.jpg" }),
  ).toEqual([image("card.jpg")]);
  expect(
    updateCovers({ cardImage: null, schema, actionImage: "project.jpg" }),
  ).toEqual([image("uploads/a.jpg", "Volunteers"), image("b.jpg")]);
  expect(
    updateCovers({
      cardImage: null,
      schema: { blocks: [] },
      actionImage: "project.jpg",
    }),
  ).toEqual([image("project.jpg")]);
  expect(
    updateCovers({ cardImage: null, schema: null, actionImage: null }),
  ).toEqual([]);
});

it("lists an image the update repeats once", () => {
  const repeated: DisplayOnlySchema = {
    blocks: [
      { type: "display", kind: "images", images: [{ src: "a.jpg" }] },
      { type: "display", kind: "images", images: [{ src: "a.jpg" }] },
    ],
  };
  expect(
    updateCovers({ cardImage: "a.jpg", schema: repeated, actionImage: null }),
  ).toEqual([image("a.jpg")]);
  expect(
    updateCovers({ cardImage: null, schema: repeated, actionImage: null }),
  ).toEqual([image("a.jpg")]);
});

it("puts videos, nested ones included, before the body's images", () => {
  const withVideos: DisplayOnlySchema = {
    blocks: [
      { type: "display", kind: "images", images: [{ src: "a.jpg" }] },
      {
        type: "display",
        kind: "video",
        src: "videos/1",
        videoId: 37,
        caption: "Planting day",
      },
      { type: "display", kind: "video", src: "" },
      {
        type: "display",
        kind: "accordion",
        sections: [
          {
            title: "More",
            blocks: [
              {
                type: "display",
                kind: "video",
                src: "https://videos.test/legacy",
              },
            ],
          },
        ],
      },
    ],
  };
  expect(
    updateCovers({
      cardImage: null,
      schema: withVideos,
      actionImage: "project.jpg",
    }),
  ).toEqual([
    {
      kind: CoverKind.Video,
      src: "videos/1",
      alt: "Video: Planting day",
      videoId: 37,
    },
    { kind: CoverKind.Video, src: "https://videos.test/legacy", alt: "Video" },
    image("a.jpg"),
  ]);
});

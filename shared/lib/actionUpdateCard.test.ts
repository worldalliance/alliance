import type { DisplayOnlySchema } from "@alliance/common/forms/display-only-schema";
import { CoverKind, type UpdateCover } from "@alliance/common/update-covers";
import { expect, it } from "bun:test";
import {
  participatedLabel,
  updateExcerpt,
  updateMosaic,
} from "./actionUpdateCard";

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

it("shows three tiles and counts the rest", () => {
  const covers = ["a", "b", "c", "d", "e"].map((src) => image(src));
  expect(updateMosaic(covers)).toEqual({
    tiles: covers.slice(0, 3),
    hiddenCount: 2,
  });
  expect(updateMosaic(covers.slice(0, 2))).toEqual({
    tiles: covers.slice(0, 2),
    hiddenCount: 0,
  });
});

it("labels participation only when someone participated", () => {
  expect(participatedLabel(1)).toBe("1 member participated");
  expect(participatedLabel(1234)).toBe("1,234 members participated");
  expect(participatedLabel(0)).toBeNull();
  expect(participatedLabel(undefined)).toBeNull();
});

it("previews the first non-empty text block as plain text", () => {
  expect(updateExcerpt(schema)).toBe(
    "We planted 400 trees across the city. Most planted: Oaks Elms",
  );
  expect(updateExcerpt({ blocks: [] })).toBeNull();
});

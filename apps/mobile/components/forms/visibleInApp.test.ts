import { type PageItem } from "@alliance/common/forms/form-schema";
import {
  buildFlowScreens,
  visibleFlowScreenIndices,
} from "@alliance/shared/forms/flowScreens";
import { describe, expect, it } from "bun:test";
import { isPageLeftOutOfApp, visibleInApp } from "./visibleInApp";

const downloadApp: PageItem = { id: "d", type: "display", kind: "downloadApp" };
const text: PageItem = { id: "t", type: "display", kind: "text", text: "t" };

const question: PageItem = {
  id: "q",
  type: "input",
  kind: "text",
  label: "Town",
};

describe("isPageLeftOutOfApp", () => {
  it.each([
    ["a download page with text", [text, downloadApp], true],
    ["a download page with a question", [question, downloadApp], false],
    ["a page without the block", [text], false],
  ])("%s", (_, fields, leftOut) => {
    expect(isPageLeftOutOfApp({ id: "p", fields }, () => true)).toBe(leftOut);
  });
});

it("leaves out a download page whose only question is hidden", () => {
  expect(
    isPageLeftOutOfApp(
      { id: "p", fields: [question, downloadApp] },
      (element) => element !== question,
    ),
  ).toBe(true);
});

describe("visibleInApp", () => {
  it("leaves out the download app block, and a step holding only it", () => {
    const screens = buildFlowScreens({
      pages: [
        { id: "p1", fields: [downloadApp] },
        { id: "p2", fields: [text, downloadApp] },
      ],
      outputViews: [],
    });
    expect(
      visibleFlowScreenIndices({
        screens,
        visiblePageIndices: [0, 1],
        isElementVisible: visibleInApp(() => true),
      }),
    ).toEqual([1]);
  });

  it("keeps an element its conditions hide hidden", () => {
    const isVisible = visibleInApp((element) => element !== text);
    expect(isVisible(text)).toBe(false);
    expect(isVisible({ ...text, id: "t2" })).toBe(true);
  });
});

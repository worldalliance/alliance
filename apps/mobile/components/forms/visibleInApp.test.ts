import { type PageItem } from "@alliance/common/forms/form-schema";
import { describe, expect, it } from "bun:test";
import { visibleInApp } from "./visibleInApp";

const text: PageItem = { id: "t", type: "display", kind: "text", text: "t" };

describe("visibleInApp", () => {
  it("keeps an element its conditions hide hidden", () => {
    const isVisible = visibleInApp((element) => element !== text);
    expect(isVisible(text)).toBe(false);
    expect(isVisible({ ...text, id: "t2" })).toBe(true);
  });
});

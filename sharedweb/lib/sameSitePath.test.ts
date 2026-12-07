import { describe, expect, it } from "bun:test";
import { sameSitePath } from "./sameSitePath";

describe("sameSitePath", () => {
  it("keeps a path on this site with its search and fragment", () => {
    expect(sameSitePath("/actions/12?tab=responses#row-3", "/f")).toBe(
      "/actions/12?tab=responses#row-3",
    );
  });

  it.each([
    null,
    "",
    "actions/12",
    "javascript:alert(1)",
    "https://example.com",
    "//example.com",
    "/\\example.com",
    "/\\/example.com",
    "\\/example.com",
    "/\t/example.com",
    "/.//example.com",
    "/..//example.com",
  ])("falls back for %p", (target) => {
    expect(sameSitePath(target, "/fallback")).toBe("/fallback");
  });
});

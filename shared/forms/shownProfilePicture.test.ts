import { describe, expect, it } from "bun:test";
import { shownProfilePicture } from "./shownProfilePicture";

const shown = (overrides: {
  autoExtractUserData?: boolean;
  locked?: boolean;
  required?: boolean;
}) =>
  shownProfilePicture({
    field: { autoExtractUserData: overrides.autoExtractUserData ?? true },
    profilePicture: "old.webp",
    locked: overrides.locked ?? false,
    required: overrides.required ?? false,
  });

describe("shownProfilePicture", () => {
  it("shows the picture an optional field that sets it would keep", () => {
    expect(shown({})).toBe("old.webp");
  });

  it.each([
    ["required", { required: true }],
    ["doesn't set the picture", { autoExtractUserData: false }],
    ["is locked", { locked: true }],
  ])("shows none when the field %s", (_, overrides) => {
    expect(shown(overrides)).toBeNull();
  });
});

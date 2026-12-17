import { type AnyField } from "@alliance/common/forms/form-schema";
import { outputFieldPublicToggle } from "../lib/copy";
import { outputPublicToggle } from "./outputPublicToggle";

const field = (output?: AnyField["output"]): AnyField => ({
  id: "answer",
  type: "input",
  kind: "text",
  label: "Answer",
  output,
});

describe("outputPublicToggle", () => {
  it("shows no toggle for a field that isn't an output", () => {
    expect(outputPublicToggle(field(), true)).toBeNull();
    expect(outputPublicToggle(field({ output: false }), true)).toBeNull();
  });

  it.each([
    { kind: "textarea", autoExtractUserData: true },
    { kind: "image", autoExtractUserData: true },
    { kind: "file", autoExtractUserData: true },
  ] as const)(
    "shows no toggle for an output that also fills in the profile ($kind)",
    (extracting) => {
      const answer: AnyField = {
        id: "bio",
        type: "input",
        label: "Bio",
        output: { output: true },
        ...extracting,
      };
      expect(outputPublicToggle(answer, true)).toBeNull();
      expect(
        outputPublicToggle({ ...answer, autoExtractUserData: false }, true)
          ?.label,
      ).toBe(outputFieldPublicToggle.hidePublicly);
    },
  );

  it.each([
    { privateByDefault: false, sharePublicly: true, checked: false },
    { privateByDefault: false, sharePublicly: false, checked: true },
    { privateByDefault: true, sharePublicly: true, checked: false },
    { privateByDefault: true, sharePublicly: false, checked: true },
  ])(
    "offers to hide every response, checked when hidden (privateByDefault=$privateByDefault, sharePublicly=$sharePublicly)",
    ({ privateByDefault, sharePublicly, checked }) => {
      const toggle = outputPublicToggle(
        field({ output: true, privateByDefault }),
        sharePublicly,
      );
      expect(toggle?.label).toBe(outputFieldPublicToggle.hidePublicly);
      expect(toggle?.checked).toBe(checked);
      expect(toggle?.sharePubliclyWhen(true)).toBe(false);
      expect(toggle?.sharePubliclyWhen(false)).toBe(true);
    },
  );
});

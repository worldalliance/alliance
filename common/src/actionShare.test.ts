import { isActionShareable } from "./actionShare";

it.each([
  { visibilityMode: "public", publicOnly: false, expected: true },
  { visibilityMode: "all_members", publicOnly: false, expected: false },
  {
    visibilityMode: "participating_groups",
    publicOnly: false,
    expected: false,
  },
  { visibilityMode: "all_members", publicOnly: true, expected: true },
])(
  "$visibilityMode with publicOnly=$publicOnly → $expected",
  ({ expected, ...action }) => {
    expect(isActionShareable(action)).toBe(expected);
  },
);

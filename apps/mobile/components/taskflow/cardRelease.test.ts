import { opensOnRelease } from "./cardRelease";

it.each([
  { drag: "a long drag", travel: -120, velocity: 0, opens: true },
  { drag: "a short flick", travel: -20, velocity: -900, opens: true },
  { drag: "a short drag", travel: -60, velocity: -100, opens: false },
  { drag: "a fast twitch", travel: -5, velocity: -900, opens: false },
  { drag: "a drag down", travel: 120, velocity: 900, opens: false },
])("$drag let go opens: $opens", ({ travel, velocity, opens }) => {
  expect(opensOnRelease({ released: true, travel, velocity })).toBe(opens);
});

it("never opens from a drag the system cancelled, however far it went", () => {
  expect(
    opensOnRelease({ released: false, travel: -300, velocity: -2000 }),
  ).toBe(false);
});

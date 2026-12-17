import { END_CARD_NAME } from "@alliance/shared/lib/useNextTask";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, mock } from "bun:test";
import { makeMutable } from "react-native-reanimated";
import { motion } from "../../lib/testing/motionStandIns";
import NextTaskCard from "./NextTaskCard";

const HEIGHT = 800;

let sweep = makeMutable(0);
let onOpen = mock(() => {});
let used = mock(() => {});
beforeEach(() => {
  motion.reset();
  sweep = makeMutable(0);
  onOpen = mock(() => {});
  used = mock(() => {});
});

const renderCard = ({ drawn = true, showing = false } = {}) =>
  render(
    <NextTaskCard
      next={null}
      below={null}
      drawn={drawn}
      hint={{ showing, used }}
      sweep={sweep}
      bottomInset={0}
      onOpen={onOpen}
    />,
  );

const drag = (travel: number, { released = true, velocity = 0 } = {}) =>
  act(() => {
    motion.pan.onBegin?.();
    motion.pan.onUpdate?.({ translationY: travel, velocityY: velocity });
    motion.pan.onFinalize?.(
      { translationY: travel, velocityY: velocity },
      released,
    );
  });

/** Runs what the UI thread handed the JS thread, through any animation that ends meanwhile. */
const settle = async () => {
  for (let round = 0; round < 3; round++) {
    await act(async () => {
      motion.runQueued();
      await Promise.resolve();
    });
  }
};

const card = () =>
  screen.getByRole("button", { name: END_CARD_NAME, hidden: true });

it("stays hidden and inert until the page it uncovers has drawn", async () => {
  renderCard({ drawn: false });
  const root = card().parentElement;
  expect(root?.getAttribute("aria-hidden")).toBe("true");
  expect(root?.dataset.pointerEvents).toBe("none");
  expect(root?.style.opacity).toBe("0");
  drag(-200);
  await settle();
  expect(onOpen).not.toHaveBeenCalled();
  expect(sweep.value).toBe(0);
});

it("sweeps its screen away, then opens, once dragged far enough", async () => {
  renderCard();
  drag(-200);
  await settle();
  expect(sweep.value).toBe(-HEIGHT);
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(used).toHaveBeenCalled();
});

it("opens at once under Reduce Motion", async () => {
  motion.reduceMotion = true;
  renderCard();
  drag(-200);
  expect(onOpen).not.toHaveBeenCalled();
  act(() => motion.runQueued());
  expect(onOpen).toHaveBeenCalledTimes(1);
});

it("ignores a touch once it is leaving", async () => {
  renderCard();
  drag(-200);
  drag(100);
  await settle();
  expect(sweep.value).toBe(-HEIGHT);
  expect(onOpen).toHaveBeenCalledTimes(1);
});

it.each([{ reduceMotion: false }, { reduceMotion: true }])(
  "neither moves nor opens once replaced between release and opening, reduce motion $reduceMotion",
  async ({ reduceMotion }) => {
    motion.reduceMotion = reduceMotion;
    const { unmount } = renderCard();
    drag(-200);
    unmount();
    await settle();
    expect(sweep.value).toBe(0);
    expect(onOpen).not.toHaveBeenCalled();
  },
);

it("opens nothing once replaced while it rises", async () => {
  const { unmount } = renderCard();
  drag(-200);
  act(() => motion.runQueued());
  unmount();
  await settle();
  expect(onOpen).not.toHaveBeenCalled();
});

it.each([
  { gesture: "a short drag", travel: -20, released: true },
  { gesture: "a touch the system cancelled", travel: 0, released: false },
])("bobs its hint again after $gesture", async ({ travel, released }) => {
  renderCard({ showing: true });
  expect(motion.repeats).toBe(1);
  drag(travel, { released });
  expect(motion.repeats).toBe(2);
  expect(onOpen).not.toHaveBeenCalled();
});

it.each([
  { case: "with Reduce Motion", reduceMotion: true, showing: true },
  { case: "once the hint is gone", reduceMotion: false, showing: false },
])("never bobs $case", ({ reduceMotion, showing }) => {
  motion.reduceMotion = reduceMotion;
  renderCard({ showing });
  drag(-20);
  expect(motion.repeats).toBe(0);
});

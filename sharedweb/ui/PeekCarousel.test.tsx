import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { PeekCarousel } from "./PeekCarousel";

const SLIDE = 288;
const GAP = 12;
const COUNT = 4;

const isSlide = (element: HTMLElement) =>
  element.getAttribute("aria-roledescription") === "slide";
const restores: (() => void)[] = [];

function layOutProperty(
  name: "offsetWidth" | "offsetLeft",
  get: (this: HTMLElement) => number,
) {
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, name);
  if (!original) throw new Error(`no ${name} to replace`);
  Object.defineProperty(HTMLElement.prototype, name, {
    configurable: true,
    get,
  });
  restores.push(() =>
    Object.defineProperty(HTMLElement.prototype, name, original),
  );
}

/** Lays the track out `width` wide, its slides in a row. */
function layOut(width: number) {
  layOutProperty("offsetWidth", function () {
    return isSlide(this) ? SLIDE : width;
  });
  layOutProperty("offsetLeft", function () {
    const at = [...(this.parentElement?.children ?? [])].indexOf(this);
    return isSlide(this) ? at * (SLIDE + GAP) : 0;
  });
}

afterEach(() => {
  for (const restore of restores.splice(0)) restore();
});

function Carousel({ start = 0 }: { start?: number }) {
  const [index, setIndex] = useState(start);
  return (
    <PeekCarousel
      count={COUNT}
      index={index}
      onIndexChange={setIndex}
      slideKey={String}
      itemName="project"
      renderSlide={(position) => <button>Pick {position + 1}</button>}
    />
  );
}

const next = () =>
  screen.getByRole<HTMLButtonElement>("button", { name: "Next project" });
const dots = () => screen.getAllByRole("button", { name: /^Show project/ });
const slides = () =>
  screen.getAllByRole("group", { name: /^\d of 4$/, hidden: true });

it("ends once the last slide is in view", () => {
  layOut(SLIDE * 2 + GAP);
  render(<Carousel />);

  expect(dots()).toHaveLength(3);
  fireEvent.click(next());
  expect(next().disabled).toBe(false);
  fireEvent.click(next());
  expect(next().disabled).toBe(true);
  expect(slides().map((slide) => slide.hasAttribute("inert"))).toEqual([
    true,
    true,
    false,
    false,
  ]);
});

it("goes to the last slide when they fit one at a time", () => {
  layOut(SLIDE + 60);
  render(<Carousel start={2} />);

  expect(dots()).toHaveLength(COUNT);
  fireEvent.click(next());
  expect(next().disabled).toBe(true);
});

it("has no controls when every slide fits", () => {
  layOut(2000);
  render(<Carousel start={3} />);

  expect(screen.queryByRole("button", { name: /project/ })).toBeNull();
});

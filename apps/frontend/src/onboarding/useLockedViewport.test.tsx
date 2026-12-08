import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, jest } from "bun:test";
import { useLockedViewport } from "./useLockedViewport";

function Panel() {
  useLockedViewport(true);
  return <input aria-label="Sign your full name" />;
}

const nextFrame = () =>
  new Promise((resolve) => requestAnimationFrame(resolve));

const viewport = Object.assign(new EventTarget(), {
  height: window.innerHeight,
  offsetTop: 0,
});
const original = Object.getOwnPropertyDescriptor(window, "visualViewport");
const scrollIntoView = jest.fn();

beforeEach(() => {
  viewport.height = window.innerHeight;
  Object.defineProperty(window, "visualViewport", {
    configurable: true,
    value: viewport,
  });
  HTMLElement.prototype.scrollIntoView = scrollIntoView;
  scrollIntoView.mockClear();
});

afterEach(() => {
  if (original) Object.defineProperty(window, "visualViewport", original);
});

it("centres the focused field once the keyboard has opened", async () => {
  render(<Panel />);
  screen.getByRole("textbox").focus();

  viewport.height = window.innerHeight - 300;
  viewport.dispatchEvent(new Event("resize"));
  await nextFrame();

  expect(
    document.documentElement.style.getPropertyValue("--ob-keyboard-inset"),
  ).toBe("300px");
  expect(scrollIntoView).toHaveBeenCalledWith({ block: "center" });

  scrollIntoView.mockClear();
  viewport.dispatchEvent(new Event("scroll"));
  await nextFrame();
  expect(scrollIntoView).not.toHaveBeenCalled();
});

it("leaves the panel alone when nothing is being typed into", async () => {
  render(<Panel />);

  viewport.height = window.innerHeight - 300;
  viewport.dispatchEvent(new Event("resize"));
  await nextFrame();

  expect(scrollIntoView).not.toHaveBeenCalled();
});

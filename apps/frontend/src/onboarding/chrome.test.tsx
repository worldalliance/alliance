import { fireEvent, render, screen } from "@testing-library/react";
import { FooterNav } from "./chrome";

it("keeps the next button focusable while it waits, ignoring presses", () => {
  const onNext = jest.fn();
  render(<FooterNav onNext={onNext} nextLabel="Get started" loading />);

  const next = screen.getByRole("button");
  expect(next.hasAttribute("disabled")).toBe(false);
  expect(next.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(next);
  expect(onNext).not.toHaveBeenCalled();
});

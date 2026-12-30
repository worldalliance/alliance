import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "bun:test";
import { FilterFold } from "./FilterFold";

afterEach(cleanup);

it("says how many folded filters are set, and opens them", () => {
  render(
    <FilterFold active={2}>
      <label>
        Tag <input />
      </label>
    </FilterFold>,
  );
  const button = screen.getByRole("button", { name: "Filters 2 set" });
  expect(button.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  const panel = document.getElementById(
    button.getAttribute("aria-controls") ?? "",
  );
  expect(panel?.contains(screen.getByLabelText("Tag"))).toBe(true);
});

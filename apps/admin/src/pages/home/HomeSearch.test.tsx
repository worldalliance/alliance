import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, mock } from "bun:test";
import { OpenPaletteContext } from "../../shell/openPalette";
import { HomeSearch } from "./HomeSearch";

afterEach(cleanup);

it("opens the shell's search", () => {
  const openPalette = mock();
  render(
    <OpenPaletteContext value={openPalette}>
      <HomeSearch />
    </OpenPaletteContext>,
  );
  fireEvent.click(screen.getByRole("button", { name: /^Search/ }));
  expect(openPalette).toHaveBeenCalledTimes(1);
});

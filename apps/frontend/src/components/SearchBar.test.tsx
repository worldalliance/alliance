import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import SearchBar from "./SearchBar";

let searchFails = true;

serveApi(
  routes({
    "GET /search/all": () =>
      searchFails
        ? Response.json({ message: "Internal server error" }, { status: 500 })
        : Response.json([
            { id: "user-1", name: "Ada", type: "user", webAppLocation: "/ada" },
            {
              id: "user-2",
              name: "Adam",
              type: "user",
              webAppLocation: "/adam",
            },
          ]),
    "POST /search/selected": () => Response.json({}),
  }),
);

afterEach(() => {
  searchFails = true;
});

const Path = () => <p data-testid="path">{useLocation().pathname}</p>;

const renderSearch = () => {
  render(
    <MemoryRouter>
      <SearchBar />
      <Path />
    </MemoryRouter>,
    { wrapper: queryWrapper().wrapper },
  );
  return screen.getByRole<HTMLInputElement>("combobox", { name: "Search" });
};

const searchForAda = async () => {
  searchFails = false;
  const input = renderSearch();
  input.focus();
  fireEvent.change(input, { target: { value: "ada" } });
  await screen.findByRole("option", { name: "Ada" });
  return input;
};

it("opens the result the arrow keys reach, and clears the field", async () => {
  const input = await searchForAda();
  fireEvent.keyDown(input, { key: "ArrowDown" });
  const adam = screen.getByRole("option", { name: "Adam", selected: true });
  expect(input.getAttribute("aria-activedescendant")).toBe(adam.id);

  fireEvent.keyDown(input, { key: "Enter" });
  expect(screen.getByTestId("path").textContent).toBe("/adam");
  expect(input.value).toBe("");
});

it("closes the results on Escape, keeping the text until a second press", async () => {
  const input = await searchForAda();
  fireEvent.keyDown(input, { key: "Escape" });
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(input.value).toBe("ada");

  fireEvent.keyDown(input, { key: "Enter" });
  expect(screen.getByTestId("path").textContent).toBe("/");

  fireEvent.keyDown(input, { key: "Escape" });
  expect(input.value).toBe("");
});

it("closes the results on leaving the field, keeping the text", async () => {
  const input = await searchForAda();
  act(() => input.blur());
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(input.value).toBe("ada");
});

it("clears the text from its button and returns to the field", async () => {
  const input = await searchForAda();
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(input.value).toBe("");
  expect(document.activeElement).toBe(input);
});

it("offers a retry when a search fails", async () => {
  const input = renderSearch();
  fireEvent.change(input, { target: { value: "ada" } });
  await screen.findByText("Couldn't search.");
  expect(screen.queryByText("No results found")).toBeNull();

  searchFails = false;
  fireEvent.click(screen.getByText("Try again"));

  await screen.findByText("Ada");
});

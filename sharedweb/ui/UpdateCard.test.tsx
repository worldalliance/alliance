import { render, screen } from "@testing-library/react";
import { expect, it } from "bun:test";
import { MemoryRouter } from "react-router";
import { UpdateCard } from "./UpdateCard";

const update = {
  id: 1,
  actionId: 7,
  actionName: "Plant trees",
  title: "We planted 400 trees",
  date: null,
  cardImage: null,
  schema: {},
};

it("is a static card, without a link or date, when it has no link", () => {
  const { container } = render(
    <MemoryRouter>
      <UpdateCard update={update} selected />
    </MemoryRouter>,
  );
  expect(screen.getByText("We planted 400 trees")).toBeTruthy();
  expect(screen.queryByRole("link")).toBeNull();
  expect(container.querySelector(".border-green")).toBeTruthy();
});

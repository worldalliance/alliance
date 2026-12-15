import { emptyTaskFormSchema } from "@alliance/common/forms/empty-task-form-schema";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { fireEvent, screen } from "@testing-library/react";
import { fromMainMenu } from "../../../lib/testing/formCanvas";
import { renderTaskFormBuilder } from "../../../lib/testing/renderFormBuilder";

serveApi(routes({}, () => Response.json([])));

const ADD = "Add Kora review";
const PLACEHOLDER = /Members review chatbot conversations here/;

it("adds one Kora review page to a Kora review task's form", () => {
  renderTaskFormBuilder(emptyTaskFormSchema(), { koraReview: true });
  expect(screen.getByRole("button", { name: "Add element" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: ADD }));
  expect(screen.getByText(PLACEHOLDER)).toBeTruthy();
  expect(screen.queryByRole("button", { name: ADD })).toBeNull();
  expect(screen.queryByRole("button", { name: "Add element" })).toBeNull();
});

it("offers it from the main menu too", () => {
  renderTaskFormBuilder(emptyTaskFormSchema(), { koraReview: true });
  fromMainMenu(ADD);
  expect(screen.getByText(PLACEHOLDER)).toBeTruthy();
});

it("offers no Kora review page to other task forms", () => {
  renderTaskFormBuilder(emptyTaskFormSchema());
  expect(screen.queryByRole("button", { name: ADD })).toBeNull();
});

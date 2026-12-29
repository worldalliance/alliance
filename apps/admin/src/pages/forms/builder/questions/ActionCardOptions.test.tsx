import { DetailForm } from "@alliance/common/forms/contribution";
import type { RadioField } from "@alliance/common/forms/form-schema";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { SiteAppProvider } from "../../../../ui/SiteAppProvider";
import { ActionCardOptions } from "./ActionCardOptions";

const action = (
  id: number,
  name: string,
  taskFormId: number | null = null,
) => ({
  id,
  name,
  usersCompleted: 0,
  taskFormId,
  taskKind: "form",
  variantFormIds: [],
  onboarding: false,
  memberActionDeadline: null,
});

serveApi(
  routes({
    "GET /actions/all": () =>
      Response.json([
        action(12, "Clean air", 3),
        action(40, "Fair pay"),
        action(41, "Draft only"),
        action(42, "No updates"),
      ]),
    "GET /tasks/adminForm/3": () =>
      Response.json({
        schema: {
          pages: [
            {
              id: "p",
              fields: [
                { id: "n", type: "input", kind: "number", label: "How many?" },
                { id: "m", type: "input", kind: "number", label: "How many?" },
                { id: "done", type: "input", kind: "checkbox", label: "Done" },
                { id: "t", type: "input", kind: "textarea", label: "Why?" },
              ],
            },
          ],
          outputViews: [],
        },
      }),
    "GET /actions/updates/admin": () =>
      Response.json([
        update({ actionId: 12, visibleAt: "2026-01-01T00:00:00.000Z" }),
        update({ actionId: 40, visibleAt: "2999-01-01T00:00:00.000Z" }),
        update({ actionId: 41, visibleAt: null }),
      ]),
  }),
);

function update(params: { actionId: number; visibleAt: string | null }) {
  return {
    id: params.actionId * 10,
    title: "An update",
    date: "2026-01-01T00:00:00.000Z",
    schema: { pages: [] },
    cardImage: null,
    ...params,
  };
}

let latest: RadioField["options"] = [];

function Harness() {
  const [options, setOptions] = useState<RadioField["options"]>([]);
  latest = options;
  return (
    <MemoryRouter>
      <SiteAppProvider>
        <ActionCardOptions
          options={options}
          showContributions
          onChange={setOptions}
        />
      </SiteAppProvider>
    </MemoryRouter>
  );
}

it("adds a card and names it after the task picked for it", async () => {
  render(<Harness />, queryWrapper());

  fireEvent.click(screen.getByRole("button", { name: "Add update card" }));
  const picker = screen.getByRole("combobox", { name: "Task for card 1" });
  await waitFor(() => expect(picker.hasAttribute("disabled")).toBe(false));
  fireEvent.change(picker, { target: { value: "40" } });

  expect(latest).toEqual([{ label: "Fair pay", value: "40" }]);
});

it("offers only tasks with a published or scheduled update", async () => {
  render(<Harness />, queryWrapper());

  fireEvent.click(screen.getByRole("button", { name: "Add update card" }));
  const picker = screen.getByRole("combobox", { name: "Task for card 1" });
  await waitFor(() => expect(picker.hasAttribute("disabled")).toBe(false));

  const names = Array.from(
    picker.querySelectorAll("option"),
    (option) => option.textContent,
  );
  expect(names).toEqual(["Choose a task…", "Clean air", "Fair pay"]);
});

it("writes what a member did from their answers to the task's questions", async () => {
  render(<Harness />, queryWrapper());

  fireEvent.click(screen.getByRole("button", { name: "Add update card" }));
  const picker = screen.getByRole("combobox", { name: "Task for card 1" });
  await waitFor(() => expect(picker.hasAttribute("disabled")).toBe(false));
  fireEvent.change(picker, { target: { value: "12" } });
  fireEvent.click(
    screen.getByRole("button", { name: "Add personal sentence" }),
  );
  const addDetail = screen.getByRole("button", { name: "Add detail" });
  await waitFor(() => expect(addDetail.hasAttribute("disabled")).toBe(false));
  fireEvent.click(addDetail);
  screen.getByRole("option", { name: "How many? (asked in 2 places)" });
  fireEvent.click(addDetail);
  fireEvent.change(screen.getByRole("combobox", { name: "Detail 2" }), {
    target: { value: "t" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Show only for an answer" }),
  );
  fireEvent.change(screen.getByRole("textbox", { name: "Personal sentence" }), {
    target: { value: "You ran {1 test/tests}[ in {2}]." },
  });

  expect(latest).toEqual([
    {
      label: "Clean air",
      value: "12",
      contribution: {
        text: "",
        personal: [
          {
            text: "You ran {1 test/tests}[ in {2}].",
            details: [
              {
                form: DetailForm.Amount,
                questions: [{ fieldIds: ["n", "m"] }],
              },
              { form: DetailForm.Words, questions: [{ fieldIds: ["t"] }] },
            ],
            when: { question: { fieldIds: ["done"] }, choice: "true" },
          },
        ],
      },
    },
  ]);
});

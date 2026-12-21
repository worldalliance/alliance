import type { RadioField } from "@alliance/common/forms/form-schema";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { SiteAppProvider } from "../../../../ui/SiteAppProvider";
import { ActionCardOptions } from "./ActionCardOptions";

const action = (id: number, name: string) => ({
  id,
  name,
  usersCompleted: 0,
  taskFormId: null,
  taskKind: "form",
  variantFormIds: [],
  onboarding: false,
  memberActionDeadline: null,
});

serveApi(
  routes({
    "GET /actions/all": () =>
      Response.json([
        action(12, "Clean air"),
        action(40, "Fair pay"),
        action(41, "Draft only"),
        action(42, "No updates"),
      ]),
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
        <ActionCardOptions options={options} onChange={setOptions} />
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

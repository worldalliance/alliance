import { taskFlow } from "@alliance/shared/lib/copy";
import { makeAction } from "@alliance/shared/lib/testFixtures";
import { nextTaskName } from "@alliance/shared/lib/useNextTask";
import { act, screen } from "@testing-library/react";
import { DraftSource } from "./TaskFlow.server.testing";

export const FORM_ID = 12;
export const next = makeAction({
  id: 2,
  name: "Write to your MP",
  taskFormId: FORM_ID,
});
export const card = () =>
  screen.findByRole("button", {
    name: nextTaskName({ action: next, optionalLeft: 0 }),
  });

export const noCard = () =>
  expect(
    screen.queryByRole("button", { name: new RegExp(taskFlow.nextTask) }),
  ).toBeNull();
export const pause = (ms: number) =>
  act(() => new Promise((resolve) => setTimeout(resolve, ms)));

export const header = (text: string) => ({
  id: `h-${text}`,
  type: "display",
  kind: "header",
  text,
});
/** A form whose first page shows a value from the member's answers to form 50. */
export const scoredSchema = {
  variables: [
    {
      name: "v",
      inputs: {
        s: { kind: "sourceField", fieldId: "score", sourceFormId: 50 },
      },
      formula: "0",
    },
  ],
  pages: [{ id: "n1", fields: [header("You scored #{v}")] }],
  outputViews: [],
};

export const otherDeviceDraft = {
  source: DraftSource.OtherDevice,
  formId: FORM_ID,
  answers: { a: "Saved words" },
  pageIndex: 1,
};

/** A form whose one page only a member with a city sees. */
export const cityOnlySchema = {
  pages: [
    {
      id: "c1",
      visibleIfFormula: {
        conditions: { c1: { kind: "userHasCity", userHasCity: true } },
        formula: "c1",
      },
      fields: [header("For members with a city")],
    },
  ],
  outputViews: [],
};

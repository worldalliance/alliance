import type { ActionDto } from "@alliance/shared/client";
import {
  ActionPageTaskPanelState,
  getActionPageTaskPanelState,
} from "@alliance/shared/lib/actionPageTaskPanel";
import { makeAction, makeViewer } from "@alliance/shared/lib/testFixtures";
import { actionForFormPreview } from "./formPreview";

const stateOf = (action: ActionDto) =>
  getActionPageTaskPanelState({
    action,
    contractSigned: true,
    isAuthenticated: true,
    hasRefCode: false,
    hasGuestResponse: false,
  });

it.each([
  [
    "a task the admin completed",
    { viewer: makeViewer({ relation: "completed" }) },
  ],
  [
    "a task the admin could submit",
    { viewer: makeViewer({ canComplete: true }) },
  ],
  ["a public-only task", { publicOnly: true, viewer: makeViewer({}) }],
])("runs %s without saving, on the form asked for", (_, overrides) => {
  const preview = actionForFormPreview(
    makeAction({ taskFormId: 1, ...overrides }),
    7,
  );
  if (!preview) throw new Error("no preview");
  expect(preview.taskFormId).toBe(7);
  expect(stateOf(preview)).toBe(ActionPageTaskPanelState.StaffPreview);
});

it("has no preview for a task without a form, which would run for real", () => {
  expect(
    actionForFormPreview(
      makeAction({ taskKind: "kora_review", viewer: makeViewer({}) }),
      7,
    ),
  ).toBeNull();
});

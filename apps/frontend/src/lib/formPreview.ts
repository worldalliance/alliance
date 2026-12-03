import type { ActionDto } from "@alliance/shared/client";

/**
 * The action as its page shows it to an admin trying out one of its forms:
 * open to take, whatever the action's phase or the admin's own record, with
 * nothing saved. Null where the page can't be put in that mode.
 */
export function actionForFormPreview(
  action: ActionDto,
  formId: number,
): ActionDto | null {
  if (!action.viewer || action.taskKind !== "form") return null;
  return {
    ...action,
    taskFormId: formId,
    publicOnly: false,
    userRelation: "none",
    viewer: { ...action.viewer, relation: "none", staffPreview: true },
  };
}

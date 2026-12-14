import { koraWrapUpHasQuestions } from "@alliance/common/forms/kora-intro";
import { Action } from "src/actions/entities/action.entity";
import { Form, loadedFormSnapshot } from "src/tasks/entities/form.entity";
import { formSchemaOf } from "src/tasks/form-snapshot-schema";
import type { EntityManager } from "typeorm";

/** Whether the action's task form has a wrap-up that asks questions, which members answer in place of the review tool's built-in exit survey. */
export async function actionWrapUpAsks(
  manager: EntityManager,
  actionId: number,
): Promise<boolean> {
  const action = await manager.findOne(Action, {
    where: { id: actionId },
    select: { id: true, taskFormId: true },
  });
  if (!action || action.taskFormId === null) return false;
  const form = await manager.findOneOrFail(Form, {
    where: { id: action.taskFormId },
    relations: { formSnapshot: true },
  });
  return koraWrapUpHasQuestions(formSchemaOf(loadedFormSnapshot(form)));
}

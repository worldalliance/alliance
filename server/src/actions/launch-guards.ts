import {
  koraIntroQuestions,
  koraIntroQuestionsRefusal,
  koraReviewPageRefusal,
  TASK_FORM_IS_KORA_INTRO,
} from "@alliance/common/forms/kora-intro";
import { BadRequestException } from "@nestjs/common";
import { assertNoPartitionLaunch } from "src/suite-partitions/partition-guards";
import { Form, loadedFormSnapshot } from "src/tasks/entities/form.entity";
import { formSchemaOf } from "src/tasks/form-snapshot-schema";
import { In, type EntityManager } from "typeorm";
import { ActionEvent, ActionStatus } from "./entities/action-event.entity";

/**
 * Refuses, inside the writing transaction, a change that leaves any of the
 * actions with a `member_action` event it can't have. Writers of events, of
 * an action's kind, task form or suite, or of a form's content call it after
 * their writes.
 */
export async function assertLaunchAllowed(
  manager: EntityManager,
  actionIds: readonly number[],
): Promise<void> {
  await assertNoPartitionLaunch(manager, actionIds);
  await assertKoraIntroLaunchable(manager, actionIds);
}

/**
 * A Kora review action's task form is a view-only intro up to its review page,
 * so it can't launch with questions there. Any other action's form can't hold
 * a review page, which it would show as an empty page.
 */
async function assertKoraIntroLaunchable(
  manager: EntityManager,
  actionIds: readonly number[],
): Promise<void> {
  if (actionIds.length === 0) return;
  const launched = await manager
    .createQueryBuilder(ActionEvent, "event")
    .innerJoinAndSelect("event.action", "action")
    .where("action.id IN (:...actionIds)", { actionIds })
    .andWhere('event."newStatus" = :status', {
      status: ActionStatus.MemberAction,
    })
    .getMany();
  const actions = launched.flatMap(({ action }) =>
    !action || action.taskFormId === null
      ? []
      : [
          {
            name: action.name,
            taskFormId: action.taskFormId,
            taskKind: action.taskKind,
          },
        ],
  );
  if (actions.length === 0) return;
  const forms = await manager.find(Form, {
    where: { id: In(actions.map((action) => action.taskFormId)) },
    relations: { formSnapshot: true },
  });
  const formById = new Map(forms.map((form) => [form.id, form]));
  for (const action of actions) {
    const form = formById.get(action.taskFormId);
    if (!form) continue;
    const schema = formSchemaOf(loadedFormSnapshot(form));
    if (!TASK_FORM_IS_KORA_INTRO[action.taskKind]) {
      if (schema.pages.some((page) => page.koraReview)) {
        throw new BadRequestException(koraReviewPageRefusal(action.name));
      }
    } else if (koraIntroQuestions(schema).length > 0) {
      throw new BadRequestException(koraIntroQuestionsRefusal(action.name));
    }
  }
}

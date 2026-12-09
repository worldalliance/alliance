import { ActionTaskKind } from "@alliance/common/actionTask";
import {
  koraIntroQuestions,
  koraIntroQuestionsRefusal,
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

/** A Kora review action's task form is a view-only intro, so it can't launch with questions. */
async function assertKoraIntroLaunchable(
  manager: EntityManager,
  actionIds: readonly number[],
): Promise<void> {
  if (actionIds.length === 0) return;
  const launched = await manager
    .createQueryBuilder(ActionEvent, "event")
    .innerJoinAndSelect("event.action", "action")
    .where("action.id IN (:...actionIds)", { actionIds })
    .andWhere('action."taskKind" = :kind', {
      kind: ActionTaskKind.KoraReview,
    })
    .andWhere('event."newStatus" = :status', {
      status: ActionStatus.MemberAction,
    })
    .getMany();
  const actions = launched.flatMap(({ action }) =>
    !action || action.taskFormId === null
      ? []
      : [{ name: action.name, taskFormId: action.taskFormId }],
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
    if (koraIntroQuestions(schema).length > 0) {
      throw new BadRequestException(koraIntroQuestionsRefusal(action.name));
    }
  }
}

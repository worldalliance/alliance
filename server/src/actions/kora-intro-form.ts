import { ActionTaskKind } from "@alliance/common/actionTask";
import {
  isQuestionField,
  type FormSchema,
} from "@alliance/common/forms/form-schema";
import { BadRequestException } from "@nestjs/common";
import { Form } from "src/tasks/entities/form.entity";
import { formSchemaOf } from "src/tasks/form-snapshot-schema";
import { In, type EntityManager } from "typeorm";
import { ActionFormVariant } from "./entities/action-form-variant.entity";
import { Action } from "./entities/action.entity";

export function koraIntroInputNames(schema: FormSchema): string[] {
  return schema.pages
    .flatMap((page) => page.fields)
    .filter(isQuestionField)
    .map((field) => field.label || field.id);
}

/** A Kora review action's task form only introduces the review, so nothing on it can be answered. */
export function assertKoraIntroSchema(schema: FormSchema): void {
  const inputs = koraIntroInputNames(schema);
  if (inputs.length === 0) return;
  throw new BadRequestException(
    `A Kora review action's task form can only show information. Remove its input fields: ${inputs.join(", ")}.`,
  );
}

async function assertFormsDisplayOnly(
  em: EntityManager,
  formIds: number[],
): Promise<void> {
  if (formIds.length === 0) return;
  const forms = await em.find(Form, {
    where: { id: In(formIds) },
    relations: { formSnapshot: true },
  });
  for (const form of forms) {
    if (!form.formSnapshot) throw new Error(`form ${form.id} has no snapshot`);
    assertKoraIntroSchema(formSchemaOf(form.formSnapshot));
  }
}

export async function assertKoraActionFormsDisplayOnly(
  em: EntityManager,
  action: Pick<Action, "taskKind" | "taskFormId"> & { id?: number },
): Promise<void> {
  if (action.taskKind !== ActionTaskKind.KoraReview) return;
  const variants =
    action.id === undefined
      ? []
      : await em.find(ActionFormVariant, {
          where: { actionId: action.id },
          select: { formId: true },
        });
  await assertFormsDisplayOnly(em, [
    ...(action.taskFormId === null ? [] : [action.taskFormId]),
    ...variants.map((variant) => variant.formId),
  ]);
}

/** Refuses a schema with input fields for a form that is a Kora review action's task form or one of its variants. */
export async function assertFormSchemaFitsKoraAction(
  em: EntityManager,
  params: { formId: number; schema: FormSchema },
): Promise<void> {
  const direct = await em.exists(Action, {
    where: { taskFormId: params.formId, taskKind: ActionTaskKind.KoraReview },
  });
  const viaVariant =
    !direct &&
    (await em
      .createQueryBuilder(ActionFormVariant, "variant")
      .innerJoin(Action, "action", "action.id = variant.actionId")
      .where("variant.formId = :formId", { formId: params.formId })
      .andWhere("action.taskKind = :kind", {
        kind: ActionTaskKind.KoraReview,
      })
      .andWhere("action.deletedAt IS NULL")
      .getExists());
  if (direct || viaVariant) assertKoraIntroSchema(params.schema);
}

import { BadRequestException } from "@nestjs/common";
import type { EntityManager } from "typeorm";
import { ActionEvent, ActionStatus } from "./entities/action-event.entity";
import { Action, ActionAvailability } from "./entities/action.entity";

/**
 * Refuses, inside the writing transaction, leaving an always-on action with
 * an event after its members-taking-action event, which would give it a
 * deadline. Writers of events call it after their writes.
 */
export async function assertAlwaysOnStaysOpen(
  em: EntityManager,
  actionIds: readonly number[],
): Promise<void> {
  if (actionIds.length === 0) return;
  const closed = await em
    .createQueryBuilder(ActionEvent, "later")
    .innerJoin("later.action", "action")
    .innerJoin(
      ActionEvent,
      "launch",
      'launch."actionId" = action.id AND launch."newStatus" = :memberAction AND launch."deletedAt" IS NULL',
      { memberAction: ActionStatus.MemberAction },
    )
    .where("action.id IN (:...actionIds)", { actionIds })
    .andWhere("action.availability = :alwaysOn", {
      alwaysOn: ActionAvailability.AlwaysOn,
    })
    .andWhere("later.date > launch.date")
    .getExists();
  if (closed) {
    throw new BadRequestException(
      "An always-on task has no deadline or later events; make it weekly first",
    );
  }
}

/** Refuses an always-on action joining a weekly suite, with the reason the database check would only imply. */
export async function assertAlwaysOnOutsideSuites(
  em: EntityManager,
  update: { actionId: number; suiteId: number | null | undefined },
): Promise<void> {
  if (update.suiteId == null) return;
  if (
    await em.exists(Action, {
      where: { id: update.actionId, availability: ActionAvailability.AlwaysOn },
    })
  ) {
    throw new BadRequestException(
      "An always-on task can't be in a weekly suite; make it weekly first",
    );
  }
}

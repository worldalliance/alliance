import { ContractEventType } from "src/user/entities/contract-event.entity";
import type { User } from "src/user/entities/user.entity";
import { findLeast } from "src/utils/filter";
import type { NewMemberSequence } from "./entities/new-member-sequence.entity";

export type SequencePicks = {
  actionIds: [number, number];
  firstConfiguredAt: Date;
};

export function sequencePicks(
  row: Pick<
    NewMemberSequence,
    "firstActionId" | "secondActionId" | "firstConfiguredAt"
  > | null,
): SequencePicks | null {
  if (!row?.firstActionId || !row.secondActionId || !row.firstConfiguredAt) {
    return null;
  }
  return {
    actionIds: [row.firstActionId, row.secondActionId],
    firstConfiguredAt: row.firstConfiguredAt,
  };
}

export function firstSigning(user: Pick<User, "contractEvents">): Date | null {
  return (
    findLeast(
      (user.contractEvents ?? []).filter(
        (event) => event.type === ContractEventType.SIGNED,
      ),
      (a, b) => a.date.getTime() - b.date.getTime(),
    )?.date ?? null
  );
}

/**
 * The sequence action the member is held to at `at`: the earliest pick they
 * hadn't completed or withdrawn from by then. Null when they aren't on the
 * sequence at `at`, because they first signed before it was configured or
 * after `at`, or had already done both.
 */
export function currentSequenceActionId(params: {
  picks: SequencePicks;
  user: Pick<User, "contractEvents">;
  /** When the member first completed or withdrew from the action, or null. */
  doneAt: (actionId: number) => Date | null;
  at: Date;
}): number | null {
  const { picks, user, doneAt, at } = params;
  const signed = firstSigning(user);
  if (!signed || signed < picks.firstConfiguredAt || signed > at) {
    return null;
  }
  return (
    picks.actionIds.find((actionId) => {
      const done = doneAt(actionId);
      return !done || done > at;
    }) ?? null
  );
}

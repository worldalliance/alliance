import {
  type UserPropertyPresence,
  emptyUserPropertyPresence,
} from "./user-properties";
import type {
  AccountDerivedConditionKind,
  Condition,
} from "./visible-if-formula";

export type AccountConditionExtras = {
  userHasCity?: boolean;
  userPropertyHasValue?: UserPropertyPresence;
  /**
   * ISO datetime of the user's earliest `signed` contract event;
   * null/undefined when they have never signed.
   */
  firstContractSignedAt?: string | null;
  /**
   * How many distinct actions the user has completed; undefined is treated as
   * zero, matching the guest/never-completed evaluation.
   */
  completedActionCount?: number;
  /** Ids of the live groups the user is a member of; undefined is none. */
  groupIds?: readonly number[];
  /** Undefined is treated as false, as for a guest. */
  reviewedKoraTranscript?: boolean;
};

export function evaluateAccountCondition(
  cond: Extract<Condition, { kind: AccountDerivedConditionKind }>,
  extras: AccountConditionExtras,
): boolean {
  switch (cond.kind) {
    case "userHasCity": {
      const present = extras.userHasCity ?? false;
      return cond.userHasCity ? present : !present;
    }
    case "userPropertyHasValue": {
      const presence =
        extras.userPropertyHasValue ?? emptyUserPropertyPresence();
      const present = presence[cond.property] ?? false;
      return cond.hasValue ? present : !present;
    }
    case "firstContractSigned": {
      if (!extras.firstContractSignedAt) {
        return false;
      }
      const signedAt = Date.parse(extras.firstContractSignedAt);
      const threshold = Date.parse(cond.date);
      if (Number.isNaN(signedAt) || Number.isNaN(threshold)) {
        return false;
      }
      const { comparison } = cond;
      switch (comparison) {
        case "before":
          return signedAt < threshold;
        case "onOrAfter":
          return signedAt >= threshold;
        default:
          comparison satisfies never;
          return false;
      }
    }
    case "completedActionCount":
      return (extras.completedActionCount ?? 0) >= cond.atLeast;
    case "inGroup": {
      const groupIds = extras.groupIds ?? [];
      const member =
        cond.communityId === undefined
          ? groupIds.length > 0
          : groupIds.includes(cond.communityId);
      return cond.inGroup ? member : !member;
    }
    case "reviewedKoraTranscript":
      return (
        cond.reviewedKoraTranscript === (extras.reviewedKoraTranscript ?? false)
      );
    default:
      cond satisfies never;
      return false;
  }
}

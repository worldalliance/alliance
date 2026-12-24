import type { CohortExpression } from "@alliance/common/cohort-expression";
import { UsMembership } from "src/geo/us-membership";
import { z } from "zod";
import {
  evaluateCohortExpression,
  singleUserCohortContext,
} from "./cohort-expression.evaluator";
import { UnreadableCohort, UnreadableCohortError } from "./unreadable-cohort";

describe("an unreadable cohort beside other conditions, for one member", () => {
  const error = new UnreadableCohortError(
    new UnreadableCohort({}, new z.ZodError([])),
  );
  const context = singleUserCohortContext({
    userId: 1,
    hasTag: () => false,
    completedAction: async () => false,
    missedActionDeadline: () => Promise.reject(error),
    matchesFormField: async () => false,
    isGroupLead: async () => false,
    usMembership: async () => UsMembership.Unknown,
    isStaff: () => false,
  });
  const unreadable: CohortExpression = {
    type: "MissedActionDeadline",
    actionId: 1,
  };
  const all: CohortExpression = { type: "AllMembers" };
  const none: CohortExpression = { type: "Staff" };

  const inBothOrders = (type: "AND" | "OR", children: CohortExpression[]) =>
    Promise.allSettled(
      [children, children.toReversed()].map(async (ordered) =>
        (
          await evaluateCohortExpression({ type, children: ordered }, context)
        ).has(1),
      ),
    );
  const twice = <T>(result: T) => [result, result];

  it.each<CohortExpression>([unreadable, { type: "NOT", child: unreadable }])(
    "lets a decisive condition settle the answer beside %j",
    async (child) => {
      expect(await inBothOrders("OR", [child, all])).toEqual(
        twice({ status: "fulfilled", value: true }),
      );
      expect(await inBothOrders("AND", [child, none])).toEqual(
        twice({ status: "fulfilled", value: false }),
      );
    },
  );

  it("throws when no other condition settles it", async () => {
    const rejected = twice({ status: "rejected", reason: error });
    expect(await inBothOrders("OR", [unreadable, none])).toEqual(rejected);
    expect(await inBothOrders("AND", [unreadable, all])).toEqual(rejected);
  });
});

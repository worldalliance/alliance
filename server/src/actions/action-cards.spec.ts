import { ActionActivityType } from "@alliance/common/actionActivity";
import { describe, expect, it } from "bun:test";
import { newestPerAction, standingCompletions } from "./action-cards";
import { ActionActivity } from "./entities/action-activity.entity";

const decision = (id: number, actionId: number, type: ActionActivityType) =>
  Object.assign(new ActionActivity(), { id, actionId, type });

describe("standingCompletions", () => {
  it("keeps an action's newest decision only when it is a completion", () => {
    const completions = standingCompletions([
      decision(4, 1, ActionActivityType.USER_WONT_COMPLETE),
      decision(3, 2, ActionActivityType.USER_COMPLETED),
      decision(2, 1, ActionActivityType.USER_COMPLETED),
      decision(1, 2, ActionActivityType.USER_WONT_COMPLETE),
    ]);
    expect(
      [...completions].map(([actionId, { id }]) => [actionId, id]),
    ).toEqual([[2, 3]]);
  });
});

describe("newestPerAction", () => {
  it("takes the first item of each action", () => {
    expect([
      ...newestPerAction([
        { actionId: 1, title: "new" },
        { actionId: 1, title: "old" },
      ]).values(),
    ]).toEqual([{ actionId: 1, title: "new" }]);
  });
});

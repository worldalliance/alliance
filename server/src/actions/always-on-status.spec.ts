import { ActionActivityType } from "@alliance/common/actionActivity";
import { describe, expect, it } from "bun:test";
import { millisecondsInDay } from "date-fns/constants";
import { ActionAvailability } from "./entities/action.entity";
import {
  ViewerActionRelation,
  ViewerOptionalReason,
} from "./user-action-status";
import {
  activity,
  makeAction,
  makeEvents,
  makeLapsedUser,
  makeUser,
  NOW,
  PHASE_START,
  resolve,
  signed,
} from "./user-action-status.fixtures";

const alwaysOn = (overrides: Parameters<typeof makeAction>[0] = {}) =>
  makeAction({
    availability: ActionAvailability.AlwaysOn,
    events: makeEvents({ deadline: null }),
    ...overrides,
  });

describe("resolveUserActionStatus for always-on actions", () => {
  it("assigns a member who signed after launch, as optional always-on work", () => {
    const status = resolve({
      action: alwaysOn(),
      user: makeUser({
        contractEvents: [
          signed(new Date(PHASE_START.getTime() + millisecondsInDay)),
        ],
      }),
    });
    expect(status).toMatchObject({
      assigned: true,
      optional: true,
      optionalReason: ViewerOptionalReason.AlwaysOn,
      contractGap: false,
      deadlineAt: null,
      sequenceStep: null,
    });
  });

  it("drops a member whose contract no longer runs", () => {
    expect(
      resolve({ action: alwaysOn(), user: makeLapsedUser() }).assigned,
    ).toBe(false);
  });

  it("returns to the queue after a relaunch that follows the member's completion", () => {
    const completed = activity(ActionActivityType.USER_COMPLETED);
    const before = resolve({ action: alwaysOn(), activities: [completed] });
    expect(before.relation).toBe(ViewerActionRelation.Completed);

    const relaunched = alwaysOn({
      relaunchedAt: [new Date(completed.createdAt.getTime() + 1)],
    });
    expect(
      resolve({ action: relaunched, activities: [completed] }).relation,
    ).toBe(ViewerActionRelation.None);
  });

  it("makes the current sequence task required and the weekly task optional", () => {
    const sequence = { actionIds: [1, 2], currentActionId: 1 };
    expect(resolve({ action: alwaysOn({ id: 1 }), sequence })).toMatchObject({
      optional: false,
      optionalReason: null,
      sequenceStep: 1,
    });
    expect(resolve({ action: alwaysOn({ id: 2 }), sequence })).toMatchObject({
      optional: true,
      optionalReason: ViewerOptionalReason.AlwaysOn,
      sequenceStep: 2,
    });
    expect(resolve({ action: makeAction({ id: 3 }), sequence })).toMatchObject({
      optional: true,
      optionalReason: ViewerOptionalReason.NewMemberSequence,
      sequenceStep: null,
    });
  });

  it("keeps onboarding and contract-gap reasons ahead of the sequence", () => {
    const sequence = { actionIds: [1, 2], currentActionId: 1 };
    expect(
      resolve({ action: makeAction({ id: 3, onboarding: true }), sequence }),
    ).toMatchObject({ optional: false, optionalReason: null });
    expect(
      resolve({
        action: makeAction({ id: 3 }),
        user: makeUser({
          contractEvents: [signed(new Date(NOW.getTime() - millisecondsInDay))],
        }),
        sequence,
      }),
    ).toMatchObject({
      optional: true,
      optionalReason: ViewerOptionalReason.ContractGap,
    });
  });
});

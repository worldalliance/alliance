import { describe, expect, it } from "bun:test";
import {
  ContractEvent,
  ContractEventType,
} from "src/user/entities/contract-event.entity";
import { currentSequenceActionId, sequencePicks } from "./new-member-sequence";
import { activitiesSinceRelaunch, latestRelaunch } from "./relaunch";

const CONFIGURED = new Date("2026-03-01T00:00:00Z");
const picks = {
  actionIds: [10, 20] as [number, number],
  firstConfiguredAt: CONFIGURED,
};
const day = (n: number) => new Date(CONFIGURED.getTime() + n * 86_400_000);

function userSignedAt(...dates: Date[]) {
  return {
    contractEvents: dates.map((date, index) =>
      Object.assign(new ContractEvent(), {
        id: index + 1,
        date,
        type: ContractEventType.SIGNED,
      }),
    ),
  };
}

describe("sequencePicks", () => {
  it("needs both picks and a configured time", () => {
    expect(
      sequencePicks({
        firstActionId: 10,
        secondActionId: null,
        firstConfiguredAt: CONFIGURED,
      }),
    ).toBeNull();
    expect(
      sequencePicks({
        firstActionId: 10,
        secondActionId: 20,
        firstConfiguredAt: CONFIGURED,
      }),
    ).toEqual(picks);
  });
});

describe("currentSequenceActionId", () => {
  const noneDone = () => null;

  it("holds a member who first signed after configuration to the first pick", () => {
    expect(
      currentSequenceActionId({
        picks,
        user: userSignedAt(day(1)),
        doneAt: noneDone,
        at: day(2),
      }),
    ).toBe(10);
  });

  it("leaves out members who first signed before configuration, even after re-signing", () => {
    expect(
      currentSequenceActionId({
        picks,
        user: userSignedAt(day(5), day(-5)),
        doneAt: noneDone,
        at: day(6),
      }),
    ).toBeNull();
  });

  it("leaves out a member at a time before they signed", () => {
    expect(
      currentSequenceActionId({
        picks,
        user: userSignedAt(day(3)),
        doneAt: noneDone,
        at: day(2),
      }),
    ).toBeNull();
  });

  it("moves to the second pick once the first is done by then, and off the sequence after both", () => {
    const doneAt = (id: number) =>
      id === 10 ? day(3) : id === 20 ? day(5) : null;
    const user = userSignedAt(day(1));
    expect(currentSequenceActionId({ picks, user, doneAt, at: day(2) })).toBe(
      10,
    );
    expect(currentSequenceActionId({ picks, user, doneAt, at: day(4) })).toBe(
      20,
    );
    expect(
      currentSequenceActionId({ picks, user, doneAt, at: day(6) }),
    ).toBeNull();
  });
});

describe("relaunch", () => {
  it("counts only activity since the latest relaunch", () => {
    const action = { relaunchedAt: [day(4), day(2)] };
    expect(latestRelaunch(action)).toEqual(day(4));
    expect(
      activitiesSinceRelaunch(action, [
        { id: 1, createdAt: day(3) },
        { id: 2, createdAt: day(5) },
      ]),
    ).toEqual([{ id: 2, createdAt: day(5) }]);
    expect(latestRelaunch({ relaunchedAt: [] })).toBeNull();
  });
});

import { millisecondsInDay } from "date-fns/constants";
import {
  ContractEventType,
  isContractActiveAt,
} from "src/user/entities/contract-event.entity";
import {
  contractRetention,
  firstSignedAt,
  parseSignRange,
  type RetentionEvent,
  type RetentionMember,
} from "./contract-retention";

const DAY = millisecondsInDay;
const sign = new Date("2026-01-05T08:00:00.000Z");

const at = (days: number, from = sign) => new Date(from.getTime() + days * DAY);

const event = (
  id: number,
  days: number,
  type: ContractEventType,
  from = sign,
): RetentionEvent => ({ id, date: at(days, from), type });

const member = (
  events: RetentionEvent[],
  signedAt = events[0]?.date ?? sign,
): RetentionMember => ({ signedAt, events });

const rangeOf = (startDate: string, endDate: string) => {
  const range = parseSignRange(startDate, endDate);
  if (!range.ok) throw new Error(range.error);
  return range.value;
};

const rateOn = (cohort: ReturnType<typeof contractRetention>, day: number) =>
  cohort.points.find((point) => point.day === day)?.rate;

describe("parseSignRange", () => {
  it("covers the Pacific dates from the start through the end", () => {
    const winter = rangeOf("2026-01-05", "2026-01-11");
    expect(winter.startDate).toBe("2026-01-05");
    expect(winter.endDate).toBe("2026-01-11");
    expect(winter.start.toISOString()).toBe("2026-01-05T08:00:00.000Z");
    expect(winter.end.toISOString()).toBe("2026-01-12T08:00:00.000Z");

    const summer = rangeOf("2026-07-06", "2026-07-12");
    expect(summer.start.toISOString()).toBe("2026-07-06T07:00:00.000Z");
    expect(summer.end.toISOString()).toBe("2026-07-13T07:00:00.000Z");
  });

  it("covers one Pacific day when the dates match", () => {
    const day = rangeOf("2026-01-07", "2026-01-07");
    expect(day.start.toISOString()).toBe("2026-01-07T08:00:00.000Z");
    expect(day.end.toISOString()).toBe("2026-01-08T08:00:00.000Z");
  });

  it("ends a spring-change range at the next Pacific midnight", () => {
    const range = rangeOf("2026-03-02", "2026-03-08");
    expect(range.start.toISOString()).toBe("2026-03-02T08:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-03-09T07:00:00.000Z");
  });

  it("rejects a date that is not a calendar day", () => {
    expect(parseSignRange("2026-02-31", "2026-03-01").ok).toBe(false);
    expect(parseSignRange("yesterday", "2026-03-01").ok).toBe(false);
  });

  it("rejects an end date before the start date", () => {
    const range = parseSignRange("2026-01-08", "2026-01-07");
    expect(range.ok).toBe(false);
    if (!range.ok) expect(range.error).toBe("end-before-start");
  });
});

describe("contractRetention", () => {
  const range = rangeOf("2026-01-05", "2026-01-11");

  it("keeps a member for every finished day while the contract stays signed", () => {
    const cohort = contractRetention(
      [member([event(1, 0, ContractEventType.SIGNED)])],
      range,
      at(5),
    );

    expect(cohort.cohortSize).toBe(1);
    expect(cohort.points.map((point) => point.day)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(cohort.points.every((point) => point.rate === 1)).toBe(true);
  });

  it("drops a member on the day the suspension starts", () => {
    const cohort = contractRetention(
      [
        member([
          event(1, 0, ContractEventType.SIGNED),
          event(2, 10, ContractEventType.SUSPENDED),
        ]),
      ],
      range,
      at(30),
    );

    expect(rateOn(cohort, 9)).toBe(1);
    expect(rateOn(cohort, 10)).toBe(0);
  });

  it("counts a later reinstatement on the days in between", () => {
    const events = [
      event(1, 0, ContractEventType.SIGNED),
      event(2, 10, ContractEventType.SUSPENDED),
      event(3, 40, ContractEventType.SIGNED),
    ];
    const cohort = contractRetention([member(events)], range, at(50));

    expect(rateOn(cohort, 15)).toBe(1);
    expect(isContractActiveAt(events, at(15))).toBe(false);
  });

  it("counts a same-instant suspension as never active", () => {
    const events = [
      event(1, 0, ContractEventType.SIGNED),
      event(2, 0, ContractEventType.SUSPENDED),
    ];
    const cohort = contractRetention([member(events)], range, at(5));

    expect(cohort.cohortSize).toBe(1);
    expect(rateOn(cohort, 0)).toBe(0);
    expect(isContractActiveAt(events, sign)).toBe(false);
  });

  it("keeps a same-instant sign when it is the later event", () => {
    const events = [
      event(1, 0, ContractEventType.SUSPENDED),
      event(2, 0, ContractEventType.SIGNED),
    ];
    const cohort = contractRetention([member(events)], range, at(1));

    expect(rateOn(cohort, 0)).toBe(1);
    expect(rateOn(cohort, 1)).toBe(1);
  });

  it("stops the curve at the day every member has reached", () => {
    const later = at(3);
    const cohort = contractRetention(
      [
        member([
          event(1, 0, ContractEventType.SIGNED),
          event(2, 1, ContractEventType.SUSPENDED),
        ]),
        member([event(3, 0, ContractEventType.SIGNED, later)], later),
      ],
      range,
      at(5),
    );

    expect(cohort.points.map((point) => point.day)).toEqual([0, 1, 2]);
    expect(rateOn(cohort, 0)).toBe(1);
    expect(rateOn(cohort, 1)).toBe(0.5);
    expect(rateOn(cohort, 2)).toBe(0.5);
  });

  it("includes a sign on the end date and leaves out the surrounding midnights", () => {
    const onEndDate = new Date("2026-01-12T04:00:00.000Z");
    const cohort = contractRetention(
      [
        member([event(1, 0, ContractEventType.SIGNED, at(-0.001))], at(-0.001)),
        member([event(2, 0, ContractEventType.SIGNED)]),
        member([event(3, 0, ContractEventType.SIGNED, onEndDate)], onEndDate),
        member([event(4, 0, ContractEventType.SIGNED, range.end)], range.end),
      ],
      range,
      at(2, onEndDate),
    );

    expect(cohort.cohortSize).toBe(2);
    expect(firstSignedAt([event(5, 2, ContractEventType.SIGNED)])).toEqual(
      at(2),
    );
  });

  it("returns an empty cohort when nobody signed in the range", () => {
    const cohort = contractRetention([], range, at(1));

    expect(cohort).toMatchObject({
      startDate: "2026-01-05",
      endDate: "2026-01-11",
      cohortSize: 0,
      points: [],
    });
  });

  it("uses the first sign for the range and the clock", () => {
    const first = at(-14);
    const events = [
      event(1, 0, ContractEventType.SIGNED, first),
      event(2, 7, ContractEventType.SUSPENDED, first),
      event(3, 14, ContractEventType.SIGNED, first),
    ];
    const cohort = contractRetention(
      [member(events, firstSignedAt(events) ?? first)],
      range,
      at(5),
    );

    expect(cohort.cohortSize).toBe(0);
  });
});

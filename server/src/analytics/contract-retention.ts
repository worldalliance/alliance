import { R, type Result } from "@alliance/common/result";
import { millisecondsInDay } from "date-fns/constants";
import {
  ContractEventType,
  type ContractEvent,
} from "src/user/entities/contract-event.entity";

const TIME_ZONE = "America/Los_Angeles";

export type RetentionEvent = Pick<ContractEvent, "id" | "date" | "type">;

export type RetentionMember = {
  signedAt: Date;
  events: RetentionEvent[];
};

export type SignRange = {
  /** Inclusive Pacific midnight of the start date. */
  start: Date;
  /** Exclusive Pacific midnight of the day after the end date. */
  end: Date;
  startDate: string;
  endDate: string;
};

export type ContractRetentionPoint = {
  day: number;
  retainedCount: number;
  rate: number;
};

export type ContractRetentionCohort = {
  startDate: string;
  endDate: string;
  cohortSize: number;
  points: ContractRetentionPoint[];
};

type CivilDate = { year: number; month: number; day: number };

export function parseSignRange(
  startDate: string,
  endDate: string,
): Result<SignRange, "invalid-date" | "end-before-start"> {
  const start = parseIsoDate(startDate);
  const end = parseIsoDate(endDate);
  if (!start || !end) return R.failure("invalid-date");
  if (endDate < startDate) return R.failure("end-before-start");
  return R.success({
    start: pacificMidnight(start),
    end: pacificMidnight(addCalendarDays(end, 1)),
    startDate,
    endDate,
  });
}

export function firstSignedAt(events: RetentionEvent[]): Date | null {
  let best: RetentionEvent | null = null;
  for (const event of events) {
    if (event.type !== ContractEventType.SIGNED) continue;
    if (
      !best ||
      event.date.getTime() < best.date.getTime() ||
      (event.date.getTime() === best.date.getTime() && event.id < best.id)
    ) {
      best = event;
    }
  }
  return best?.date ?? null;
}

export function contractRetention(
  members: RetentionMember[],
  range: SignRange,
  now: Date,
): ContractRetentionCohort {
  const inRange = members.filter(
    (member) => member.signedAt >= range.start && member.signedAt < range.end,
  );
  const cohort: ContractRetentionCohort = {
    startDate: range.startDate,
    endDate: range.endDate,
    cohortSize: inRange.length,
    points: [],
  };
  if (inRange.length === 0) return cohort;

  let latest = Number.NEGATIVE_INFINITY;
  for (const member of inRange) {
    const time = member.signedAt.getTime();
    if (time > latest) latest = time;
  }
  const lastDay = Math.floor((now.getTime() - latest) / millisecondsInDay);
  for (let day = 0; day <= lastDay; day++) {
    let retainedCount = 0;
    for (const member of inRange) {
      if (retainedOnDay(member, day)) retainedCount += 1;
    }
    cohort.points.push({
      day,
      retainedCount,
      rate: retainedCount / inRange.length,
    });
  }
  return cohort;
}

function retainedOnDay(member: RetentionMember, day: number): boolean {
  const until = activeUntil(member.events);
  if (until === null) return false;
  return until > member.signedAt.getTime() + day * millisecondsInDay;
}

// At the suspension instant the contract is already inactive.
function activeUntil(events: RetentionEvent[]): number | null {
  let openAt: number | null = null;
  let until = Number.NEGATIVE_INFINITY;
  for (const event of effectiveEvents(events)) {
    switch (event.type) {
      case ContractEventType.SIGNED:
        if (openAt === null) openAt = event.date;
        break;
      case ContractEventType.SUSPENDED:
        if (openAt !== null && event.date > openAt) {
          until = Math.max(until, event.date);
        }
        openAt = null;
        break;
      default:
        throw new Error(
          `unknown contract event: ${event.type satisfies never}`,
        );
    }
  }
  if (openAt !== null) return Number.POSITIVE_INFINITY;
  return until === Number.NEGATIVE_INFINITY ? null : until;
}

function effectiveEvents(
  events: RetentionEvent[],
): { date: number; type: ContractEventType }[] {
  const byTime = new Map<number, { id: number; type: ContractEventType }>();
  for (const event of events) {
    const time = event.date.getTime();
    const current = byTime.get(time);
    if (!current || event.id > current.id) {
      byTime.set(time, { id: event.id, type: event.type });
    }
  }
  return [...byTime.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([date, event]) => ({ date, type: event.type }));
}

function parseIsoDate(value: string): CivilDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function addCalendarDays(date: CivilDate, days: number): CivilDate {
  const utc = new Date(Date.UTC(date.year, date.month - 1, date.day + days));
  return {
    year: utc.getUTCFullYear(),
    month: utc.getUTCMonth() + 1,
    day: utc.getUTCDate(),
  };
}

function pacificMidnight(date: CivilDate): Date {
  const wall = Date.UTC(date.year, date.month - 1, date.day);
  let utc = wall;
  for (let attempt = 0; attempt < 4; attempt++) {
    const next = wall - zoneOffsetMs(new Date(utc));
    if (next === utc) break;
    utc = next;
  }
  return new Date(utc);
}

function zoneOffsetMs(instant: Date): number {
  const parts = pacificParts(instant);
  const wall = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
  );
  return wall - instant.getTime();
}

function pacificParts(instant: Date): CivilDate & {
  hour: number;
  minute: number;
  second: number;
} {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(instant);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    formatted.find((part) => part.type === type)?.value ?? "";
  let year = Number(value("year"));
  let month = Number(value("month"));
  let day = Number(value("day"));
  let hour = Number(value("hour"));
  if (hour === 24) {
    hour = 0;
    const next = addCalendarDays({ year, month, day }, 1);
    year = next.year;
    month = next.month;
    day = next.day;
  }
  return {
    year,
    month,
    day,
    hour,
    minute: Number(value("minute")),
    second: Number(value("second")),
  };
}

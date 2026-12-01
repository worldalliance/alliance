import { afterEach, expect, it, mock, setSystemTime } from "bun:test";
import { addMinutes } from "date-fns";
import {
  type OtaFetchFailure,
  OtaFetchStep,
  reportOtaFailuresHourly,
} from "./otaFailureReports";

afterEach(() => {
  setSystemTime();
});

// Not the epoch: Bun 1.3.6's setSystemTime treats `new Date(0)` as a reset to the real clock.
const START = new Date("2026-01-01T00:00:00Z");
const at = (minutes: number) => setSystemTime(addMinutes(START, minutes));

it("reports each step's failure at most once an hour, on its own clock", () => {
  const report = mock((_failure: OtaFetchFailure) => {});
  const fail = reportOtaFailuresHourly(report);
  const failures: [number, OtaFetchStep][] = [
    [0, OtaFetchStep.Check],
    [5, OtaFetchStep.Check],
    [30, OtaFetchStep.Download],
    [45, OtaFetchStep.Download],
    [59, OtaFetchStep.Check],
    [61, OtaFetchStep.Check],
    [91, OtaFetchStep.Download],
  ];
  for (const [minutes, step] of failures) {
    at(minutes);
    fail({ step, cause: new Error(step) });
  }
  expect(report.mock.calls.map(([failure]) => failure.step)).toEqual([
    OtaFetchStep.Check,
    OtaFetchStep.Download,
    OtaFetchStep.Check,
    OtaFetchStep.Download,
  ]);
});

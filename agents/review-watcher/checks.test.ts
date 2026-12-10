import { describe, expect, test } from "bun:test";
import { type Check, CiState, ciOf } from "./checks";

const run = (status: string, conclusion: string | null): Check => ({
  __typename: "CheckRun",
  name: "typecheck",
  status,
  conclusion,
  detailsUrl: "https://github.com/o/r/actions/runs/1/job/2",
});

describe("ciOf", () => {
  test("no checks yet is pending, not passed", () => {
    expect(ciOf([]).state).toBe(CiState.Pending);
  });

  test("skipped and neutral checks pass", () => {
    expect(
      ciOf([
        run("COMPLETED", "SUCCESS"),
        run("COMPLETED", "SKIPPED"),
        run("COMPLETED", "NEUTRAL"),
      ]).state,
    ).toBe(CiState.Passed);
  });

  test("waits for every check before reporting a failure", () => {
    expect(
      ciOf([run("COMPLETED", "FAILURE"), run("IN_PROGRESS", "")]).state,
    ).toBe(CiState.Pending);
  });

  test.each(["FAILURE", "CANCELLED", "TIMED_OUT"])("%s fails", (conclusion) => {
    expect(ciOf([run("COMPLETED", conclusion)])).toEqual({
      state: CiState.Failed,
      failures: [
        {
          name: "typecheck",
          url: "https://github.com/o/r/actions/runs/1/job/2",
        },
      ],
    });
  });

  test("reads commit statuses too", () => {
    const status = (state: string): Check => ({
      __typename: "StatusContext",
      context: "deploy",
      state,
    });
    expect(ciOf([status("PENDING")]).state).toBe(CiState.Pending);
    expect(ciOf([status("SUCCESS")]).state).toBe(CiState.Passed);
    expect(ciOf([status("ERROR")]).state).toBe(CiState.Failed);
  });
});

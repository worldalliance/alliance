import type { FormSchema } from "@alliance/common/forms/form-schema";
import { MemberStat } from "@alliance/common/forms/member-stats";
import type { FormVariable } from "@alliance/common/forms/variables";
import { act, renderHook } from "@testing-library/react";
import { queryWrapper } from "../lib/testing/queryWrapper";
import { routes, serveApi } from "../lib/testing/serveApi";
import { useMemberStats, type MemberStatsState } from "./useMemberStats";
import {
  HistoryReader,
  SourceHistoriesStatus,
  type HistorySubject,
} from "./useVariableSourceHistories";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const STATS_DTO = {
  tasksCompleted: 13,
  tasksAssigned: 15,
  coParticipants: 259,
};

const done: FormVariable = {
  name: "done",
  inputs: { done: { kind: "memberStat", stat: MemberStat.TasksCompleted } },
  formula: "done",
};

const schemaWith = (variables: FormVariable[]): FormSchema => ({
  pages: [{ id: "p1", fields: [] }],
  outputViews: [],
  variables,
});

let answer: () => Promise<Response>;
let requests: string[];
let searches: string[];

serveApi(
  routes({
    "GET /memberStats/me": ({ request }) => {
      requests.push("me");
      searches.push(new URL(request.url).search);
      return answer();
    },
    "GET /memberStats/user/:userId": ({ params }) => {
      requests.push(`user ${params.userId}`);
      return answer();
    },
  }),
);

beforeEach(() => {
  answer = async () => json(STATS_DTO);
  requests = [];
  searches = [];
});

const settle = async () => {
  for (let tick = 0; tick < 5; tick += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
};

const render = (schema: FormSchema, subject: HistorySubject) =>
  renderHook(
    () => useMemberStats({ formId: 9, schema, subject }),
    queryWrapper(),
  );

const statsOf = (state: MemberStatsState) =>
  state.status === SourceHistoriesStatus.Ready
    ? state.memberStats
    : state.status;

describe("useMemberStats", () => {
  it("is ready without a request for a form reading no stats", async () => {
    const { result } = render(schemaWith([]), { reader: HistoryReader.Self });
    expect(statsOf(result.current)).toBeUndefined();
    await settle();
    expect(requests).toEqual([]);
  });

  it("asks for the form's period", async () => {
    render(
      { ...schemaWith([done]), memberStatsPeriod: { from: "2026-01-01" } },
      { reader: HistoryReader.Self },
    );
    await settle();
    expect(searches).toEqual(["?formId=9&from=2026-01-01"]);
  });

  it("loads the signed-in member's stats", async () => {
    const { result } = render(schemaWith([done]), {
      reader: HistoryReader.Self,
    });
    expect(result.current.status).toBe(SourceHistoriesStatus.Loading);
    await settle();
    expect(statsOf(result.current)).toEqual({
      [MemberStat.TasksCompleted]: 13,
      [MemberStat.TasksAssigned]: 15,
      [MemberStat.CoParticipants]: 259,
    });
    expect(requests).toEqual(["me"]);
  });

  it("loads a previewed member's stats", async () => {
    render(schemaWith([done]), { reader: HistoryReader.Member, userId: 42 });
    await settle();
    expect(requests).toEqual(["user 42"]);
  });

  it("has no stats for a guest", async () => {
    const { result } = render(schemaWith([done]), {
      reader: HistoryReader.Nobody,
    });
    expect(result.current).toEqual({
      status: SourceHistoriesStatus.Ready,
      memberStats: undefined,
    });
    await settle();
    expect(requests).toEqual([]);
  });

  it("waits while the user is loading", () => {
    const { result } = render(schemaWith([done]), {
      reader: HistoryReader.Pending,
    });
    expect(result.current.status).toBe(SourceHistoriesStatus.Loading);
  });

  it("fails loudly and retries", async () => {
    answer = async () => json({ message: "boom" }, 500);
    const { result } = render(schemaWith([done]), {
      reader: HistoryReader.Self,
    });
    await settle();
    const failed = result.current;
    if (failed.status !== SourceHistoriesStatus.Failed) {
      throw new Error(`expected failure, got ${failed.status}`);
    }
    answer = async () => json(STATS_DTO);
    failed.retry();
    await settle();
    expect(statsOf(result.current)).toMatchObject({
      [MemberStat.TasksCompleted]: 13,
    });
  });
});

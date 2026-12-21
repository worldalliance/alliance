import { type MemberStatsState } from "./useMemberStats";
import {
  VariableAggregatesStatus,
  type VariableAggregates,
} from "./useVariableAggregates";
import {
  SourceHistoriesStatus,
  type SourceHistories,
} from "./useVariableSourceHistories";
import { variableInputsGate } from "./variableInputsGate";

const histories = {
  loading: { status: SourceHistoriesStatus.Loading },
  failed: (retry = () => {}) => ({
    status: SourceHistoriesStatus.Failed,
    retry,
  }),
  deleted: {
    status: SourceHistoriesStatus.SourceDeleted,
    sources: new Map(),
    deletedFormIds: new Set([1]),
  },
  ready: { status: SourceHistoriesStatus.Ready, sources: new Map() },
} satisfies Record<string, SourceHistories | (() => SourceHistories)>;

const aggregates = {
  loading: { status: VariableAggregatesStatus.Loading },
  failed: (retry = () => {}) => ({
    status: VariableAggregatesStatus.Failed,
    retry,
  }),
  unavailable: {
    status: VariableAggregatesStatus.SourceUnavailable,
    aggregates: new Map(),
  },
  ready: { status: VariableAggregatesStatus.Ready, aggregates: new Map() },
} satisfies Record<string, VariableAggregates | (() => VariableAggregates)>;

const stats = {
  loading: { status: SourceHistoriesStatus.Loading },
  failed: (retry = () => {}) => ({
    status: SourceHistoriesStatus.Failed,
    retry,
  }),
  ready: { status: SourceHistoriesStatus.Ready, memberStats: undefined },
} satisfies Record<string, MemberStatsState | (() => MemberStatsState)>;

describe("variableInputsGate", () => {
  it.each([
    ["histories loading", histories.loading, aggregates.ready],
    ["aggregates loading", histories.ready, aggregates.loading],
    ["loading over a failure", histories.failed(), aggregates.loading],
  ])("waits while %s", (_, h, a) => {
    expect(
      variableInputsGate({
        histories: h,
        aggregates: a,
        memberStats: stats.ready,
      }).status,
    ).toBe(SourceHistoriesStatus.Loading);
  });

  it("shows a failure over a deletion", () => {
    expect(
      variableInputsGate({
        histories: histories.deleted,
        aggregates: aggregates.failed(),
        memberStats: stats.ready,
      }).status,
    ).toBe(SourceHistoriesStatus.Failed);
  });

  it("retries only what failed", () => {
    const retried: string[] = [];
    const gate = variableInputsGate({
      histories: histories.failed(() => retried.push("histories")),
      aggregates: aggregates.ready,
      memberStats: stats.ready,
    });
    if (gate.status !== SourceHistoriesStatus.Failed)
      throw new Error("not failed");
    gate.retry();
    expect(retried).toEqual(["histories"]);
  });

  it("retries everything that failed", () => {
    const retried: string[] = [];
    const gate = variableInputsGate({
      histories: histories.failed(() => retried.push("histories")),
      aggregates: aggregates.failed(() => retried.push("aggregates")),
      memberStats: stats.failed(() => retried.push("stats")),
    });
    if (gate.status !== SourceHistoriesStatus.Failed)
      throw new Error("not failed");
    gate.retry();
    expect(retried).toEqual(["histories", "aggregates", "stats"]);
  });

  it("waits while member stats load", () => {
    expect(
      variableInputsGate({
        histories: histories.ready,
        aggregates: aggregates.ready,
        memberStats: stats.loading,
      }).status,
    ).toBe(SourceHistoriesStatus.Loading);
  });

  it("shows member stats failing over a deletion", () => {
    expect(
      variableInputsGate({
        histories: histories.deleted,
        aggregates: aggregates.ready,
        memberStats: stats.failed(),
      }).status,
    ).toBe(SourceHistoriesStatus.Failed);
  });

  it.each([
    ["an unavailable count", histories.ready, aggregates.unavailable],
    ["a deleted history source", histories.deleted, aggregates.ready],
  ])("reports %s as deleted", (_, h, a) => {
    expect(
      variableInputsGate({
        histories: h,
        aggregates: a,
        memberStats: stats.ready,
      }).status,
    ).toBe(SourceHistoriesStatus.SourceDeleted);
  });

  it("is ready when everything is", () => {
    expect(
      variableInputsGate({
        histories: histories.ready,
        aggregates: aggregates.ready,
        memberStats: stats.ready,
      }).status,
    ).toBe(SourceHistoriesStatus.Ready);
  });
});

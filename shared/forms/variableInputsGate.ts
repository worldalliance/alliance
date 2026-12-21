import { type MemberStatsState } from "./useMemberStats";
import {
  VariableAggregatesStatus,
  type VariableAggregates,
} from "./useVariableAggregates";
import {
  SourceHistoriesStatus,
  type SourceHistories,
} from "./useVariableSourceHistories";

export type VariableInputsGate =
  | { status: SourceHistoriesStatus.Loading }
  | { status: SourceHistoriesStatus.Failed; retry: () => void }
  | { status: SourceHistoriesStatus.SourceDeleted }
  | { status: SourceHistoriesStatus.Ready };

const AGGREGATES_GATE: Record<VariableAggregatesStatus, SourceHistoriesStatus> =
  {
    [VariableAggregatesStatus.Loading]: SourceHistoriesStatus.Loading,
    [VariableAggregatesStatus.Failed]: SourceHistoriesStatus.Failed,
    [VariableAggregatesStatus.SourceUnavailable]:
      SourceHistoriesStatus.SourceDeleted,
    [VariableAggregatesStatus.Ready]: SourceHistoriesStatus.Ready,
  };

/**
 * Loading outranks a failure, and a failure a retry may clear outranks a
 * deletion none can.
 */
const GATE_RANK: Record<SourceHistoriesStatus, number> = {
  [SourceHistoriesStatus.Loading]: 3,
  [SourceHistoriesStatus.Failed]: 2,
  [SourceHistoriesStatus.SourceDeleted]: 1,
  [SourceHistoriesStatus.Ready]: 0,
};

/**
 * Whether a form can show yet, from everything its variables load. Retry
 * refetches whatever failed.
 */
export function variableInputsGate(params: {
  histories: SourceHistories;
  aggregates: VariableAggregates;
  memberStats: MemberStatsState;
}): VariableInputsGate {
  const { histories, aggregates, memberStats } = params;
  const status = [
    histories.status,
    AGGREGATES_GATE[aggregates.status],
    memberStats.status,
  ].reduce((worst, next) =>
    GATE_RANK[next] > GATE_RANK[worst] ? next : worst,
  );
  switch (status) {
    case SourceHistoriesStatus.Loading:
    case SourceHistoriesStatus.SourceDeleted:
    case SourceHistoriesStatus.Ready:
      return { status };
    case SourceHistoriesStatus.Failed:
      return {
        status,
        retry: () => {
          if (histories.status === SourceHistoriesStatus.Failed) {
            histories.retry();
          }
          if (aggregates.status === VariableAggregatesStatus.Failed) {
            aggregates.retry();
          }
          if (memberStats.status === SourceHistoriesStatus.Failed) {
            memberStats.retry();
          }
        },
      };
    default:
      throw new Error(
        `unknown variable inputs status: ${status satisfies never}`,
      );
  }
}

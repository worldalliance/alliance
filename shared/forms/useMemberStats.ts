import type { FormSchema } from "@alliance/common/forms/form-schema";
import {
  MemberStat,
  type MemberStats,
  type MemberStatsPeriod,
} from "@alliance/common/forms/member-stats";
import {
  readsMemberStats as variableReadsMemberStats,
  type FormVariable,
} from "@alliance/common/forms/variables";
import { skipToken, useQuery } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import {
  memberStatsGetForUserAdmin,
  memberStatsGetMine,
  type MemberStatsDto,
} from "../client";
import { openFormQueryOptions } from "./openFormQueryOptions";
import {
  HistoryReader,
  SourceHistoriesStatus,
  type HistorySubject,
} from "./useVariableSourceHistories";

export type MemberStatsState =
  | { status: SourceHistoriesStatus.Loading }
  | { status: SourceHistoriesStatus.Failed; retry: () => void }
  /** `memberStats` is undefined where there is no member to read, as for a guest. */
  | {
      status: SourceHistoriesStatus.Ready;
      memberStats: MemberStats | undefined;
    };

export function readsMemberStats(
  variables: readonly FormVariable[] | undefined,
): boolean {
  return (variables ?? []).some(variableReadsMemberStats);
}

function fromDto(dto: MemberStatsDto): MemberStats {
  return {
    [MemberStat.TasksCompleted]: dto.tasksCompleted,
    [MemberStat.TasksAssigned]: dto.tasksAssigned,
    [MemberStat.CoParticipants]: dto.coParticipants,
  };
}

async function fetchMemberStats(
  subject: Extract<
    HistorySubject,
    { reader: HistoryReader.Self | HistoryReader.Member }
  >,
  query: { formId: number } & MemberStatsPeriod,
): Promise<MemberStats> {
  const { reader } = subject;
  switch (reader) {
    case HistoryReader.Self:
      return fromDto(
        (await memberStatsGetMine({ query, throwOnError: true })).data,
      );
    case HistoryReader.Member:
      return fromDto(
        (
          await memberStatsGetForUserAdmin({
            path: { userId: subject.userId },
            query,
            throwOnError: true,
          })
        ).data,
      );
    default:
      throw new Error(`unknown member stats reader: ${reader satisfies never}`);
  }
}

/**
 * The stats a form's `memberStat` inputs read, for the member the form's
 * other variable inputs read, fetched once per open form. They leave out the
 * form's own task.
 */
export function useMemberStats(params: {
  formId: number;
  schema: FormSchema;
  subject: HistorySubject;
}): MemberStatsState {
  const { formId, schema, subject } = params;
  const { from, to } = schema.memberStatsPeriod ?? {};
  const needed = readsMemberStats(schema.variables);
  const fetchable =
    needed &&
    (subject.reader === HistoryReader.Self ||
      subject.reader === HistoryReader.Member)
      ? subject
      : undefined;

  const { data, isError, refetch } = useQuery({
    queryKey: ["memberStats", fetchable, formId, from, to],
    queryFn:
      fetchable !== undefined
        ? () =>
            fetchMemberStats(fetchable, { formId, from, to }).catch(
              (error: unknown) => {
                console.error("Failed to load member stats", error);
                throw error;
              },
            )
        : skipToken,
    ...openFormQueryOptions,
  });

  const retry = useCallback(() => void refetch(), [refetch]);

  return useMemo((): MemberStatsState => {
    if (!needed || subject.reader === HistoryReader.Nobody) {
      return { status: SourceHistoriesStatus.Ready, memberStats: undefined };
    }
    if (subject.reader === HistoryReader.Pending) {
      return { status: SourceHistoriesStatus.Loading };
    }
    if (isError) return { status: SourceHistoriesStatus.Failed, retry };
    if (!data) return { status: SourceHistoriesStatus.Loading };
    return { status: SourceHistoriesStatus.Ready, memberStats: data };
  }, [needed, subject.reader, isError, data, retry]);
}

export function evaluatedMemberStats(
  state: MemberStatsState,
): MemberStats | undefined {
  switch (state.status) {
    case SourceHistoriesStatus.Loading:
    case SourceHistoriesStatus.Failed:
      return undefined;
    case SourceHistoriesStatus.Ready:
      return state.memberStats;
    default:
      throw new Error(`unknown member stats status: ${state satisfies never}`);
  }
}

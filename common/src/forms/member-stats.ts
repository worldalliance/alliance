import { z } from "zod";
import { R, type Result } from "../result";

export enum MemberStat {
  TasksCompleted = "tasksCompleted",
  TasksAssigned = "tasksAssigned",
  CoParticipants = "coParticipants",
}

export type MemberStats = Readonly<Record<MemberStat, number>>;

const savedMemberStatsSchema = z.partialRecord(
  z.enum(MemberStat),
  z.number().int().nonnegative(),
);

/** The stats a response was submitted with. One saved before a stat existed lacks it. */
export type SavedMemberStats = Readonly<z.infer<typeof savedMemberStatsSchema>>;

export function readSavedMemberStats(
  value: unknown,
): Result<SavedMemberStats | null, z.ZodError> {
  const parsed = savedMemberStatsSchema.nullish().safeParse(value);
  return parsed.success
    ? R.success(parsed.data ?? null)
    : R.failure(parsed.error);
}

/**
 * The days a form's member stats count tasks from, both included, by the day a
 * task opened to members in `DEFAULT_TIME_ZONE`. A missing end is unbounded.
 */
export const memberStatsPeriodSchema = z.strictObject({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
});
export type MemberStatsPeriod = z.infer<typeof memberStatsPeriodSchema>;

export const isBackwardsPeriod = ({ from, to }: MemberStatsPeriod): boolean =>
  from !== undefined && to !== undefined && from > to;

export const MEMBER_STAT_LABELS = {
  [MemberStat.TasksCompleted]: "Tasks completed",
  [MemberStat.TasksAssigned]: "Tasks assigned",
  [MemberStat.CoParticipants]: "Members acted alongside",
} as const satisfies Record<MemberStat, string>;

export const MEMBER_STAT_DESCRIPTIONS = {
  [MemberStat.TasksCompleted]:
    "Required tasks the member completed, out of those counted as assigned, leaving out onboarding tasks and this one",
  [MemberStat.TasksAssigned]:
    "Required tasks assigned to the member that they completed or whose deadline has passed, leaving out this task, onboarding tasks, optional tasks and any during which they were away",
  [MemberStat.CoParticipants]:
    "Other members who completed any of the tasks the member completed, leaving out onboarding tasks and this one",
} as const satisfies Record<MemberStat, string>;

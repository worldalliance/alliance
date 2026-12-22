export enum MemberStat {
  TasksCompleted = "tasksCompleted",
  TasksAssigned = "tasksAssigned",
  CoParticipants = "coParticipants",
}

export type MemberStats = Readonly<Record<MemberStat, number>>;

export const MEMBER_STAT_LABELS = {
  [MemberStat.TasksCompleted]: "Tasks completed",
  [MemberStat.TasksAssigned]: "Tasks assigned",
  [MemberStat.CoParticipants]: "Members acted alongside",
} as const satisfies Record<MemberStat, string>;

export const MEMBER_STAT_DESCRIPTIONS = {
  [MemberStat.TasksCompleted]:
    "Required tasks the member completed, out of those counted as assigned",
  [MemberStat.TasksAssigned]:
    "Required tasks assigned to the member that they completed or whose deadline has passed, leaving out optional tasks and any during which they were away",
  [MemberStat.CoParticipants]:
    "Other members who completed any task the member completed",
} as const satisfies Record<MemberStat, string>;

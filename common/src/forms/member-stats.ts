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
    "Required tasks the member completed, out of those counted as assigned, leaving out onboarding tasks and this one",
  [MemberStat.TasksAssigned]:
    "Required tasks assigned to the member that they completed or whose deadline has passed, leaving out this task, onboarding tasks, optional tasks and any during which they were away",
  [MemberStat.CoParticipants]:
    "Other members who completed any of the tasks the member completed, leaving out onboarding tasks and this one",
} as const satisfies Record<MemberStat, string>;

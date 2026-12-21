import {
  MemberStat,
  type MemberStats,
} from "@alliance/common/forms/member-stats";
import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { sqlIsLatestCompletion } from "./action-activity-status";
import { MemberActionsService } from "./member-actions.service";
import { countMemberTasks } from "./member-stats";

@Injectable()
export class MemberStatsService {
  constructor(
    private readonly memberActions: MemberActionsService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async computeForUser(userId: number): Promise<MemberStats> {
    const [feed, coParticipants] = await Promise.all([
      this.memberActions.findMemberPublic(userId),
      this.countCoParticipants(userId),
    ]);
    const tasks = countMemberTasks(
      feed.map((action) => ({ status: action.status, viewer: action.viewer })),
    );
    return {
      [MemberStat.TasksCompleted]: tasks.completed,
      [MemberStat.TasksAssigned]: tasks.assigned,
      [MemberStat.CoParticipants]: coParticipants,
    };
  }

  private async countCoParticipants(userId: number): Promise<number> {
    const [row] = await this.dataSource.query<{ count: number }[]>(
      `SELECT count(DISTINCT other."userId")::int AS count
       FROM action_activity mine
       JOIN action_activity other
         ON other."actionId" = mine."actionId" AND other."userId" <> mine."userId"
       JOIN "user" u ON u.id = other."userId" AND u."deletedAt" IS NULL
       WHERE mine."userId" = $1
         AND ${sqlIsLatestCompletion("mine")}
         AND ${sqlIsLatestCompletion("other")}`,
      [userId],
    );
    return row?.count ?? 0;
  }
}

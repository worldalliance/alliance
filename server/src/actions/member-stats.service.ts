import {
  MemberStat,
  type MemberStats,
} from "@alliance/common/forms/member-stats";
import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { ActionFormLinksService } from "./action-form-links.service";
import { sqlCoCompletions } from "./co-participants";
import { MemberActionsService } from "./member-actions.service";
import { countMemberTasks } from "./member-stats";

@Injectable()
export class MemberStatsService {
  constructor(
    private readonly memberActions: MemberActionsService,
    private readonly formLinks: ActionFormLinksService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  /**
   * The stats a form shows the member. They leave out onboarding tasks, and the
   * form's own, so they read the same before and after the member submits it.
   */
  async computeForUser(params: {
    userId: number;
    formId: number | null;
  }): Promise<MemberStats> {
    const { userId, formId } = params;
    const own =
      formId === null ? null : await this.formLinks.findActionByFormId(formId);
    const [feed, coParticipants] = await Promise.all([
      this.memberActions.findMemberPublic(userId),
      this.countCoParticipants({ userId, exceptActionId: own?.id ?? null }),
    ]);
    const tasks = countMemberTasks(
      feed
        .filter((action) => action.id !== own?.id && !action.onboarding)
        .map((action) => ({ status: action.status, viewer: action.viewer })),
    );
    return {
      [MemberStat.TasksCompleted]: tasks.completed,
      [MemberStat.TasksAssigned]: tasks.assigned,
      [MemberStat.CoParticipants]: coParticipants,
    };
  }

  private async countCoParticipants(params: {
    userId: number;
    exceptActionId: number | null;
  }): Promise<number> {
    const [row] = await this.dataSource.query<{ count: number }[]>(
      `SELECT count(DISTINCT other."userId")::int AS count
       FROM ${sqlCoCompletions({ userId: "$1", exceptActionId: "$2" })}
         AND EXISTS (
           SELECT 1 FROM "user" u
           WHERE u.id = other."userId" AND u."deletedAt" IS NULL
         )`,
      [params.userId, params.exceptActionId],
    );
    return row?.count ?? 0;
  }
}

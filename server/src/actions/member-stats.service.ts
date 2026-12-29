import {
  MemberStat,
  type MemberStats,
  type MemberStatsPeriod,
} from "@alliance/common/forms/member-stats";
import { DEFAULT_TIME_ZONE } from "@alliance/common/timezone";
import { Injectable } from "@nestjs/common";
import { InjectDataSource } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { ActionFormLinksService } from "./action-form-links.service";
import { sqlCoCompletions } from "./co-participants";
import { ActionStatus } from "./entities/action-event.entity";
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
   * The stats a form shows the member, over the tasks that opened in `period`,
   * or all of them without one. They leave out onboarding tasks, and the
   * form's own, so they read the same before and after the member submits it.
   */
  async computeForUser(params: {
    userId: number;
    formId: number | null;
    period: MemberStatsPeriod | undefined;
  }): Promise<MemberStats> {
    const { userId, formId, period } = params;
    const own =
      formId === null ? null : await this.formLinks.findActionByFormId(formId);
    const inPeriod =
      period?.from || period?.to ? await this.actionIdsOpenedIn(period) : null;
    const [feed, coParticipants] = await Promise.all([
      this.memberActions.findMemberPublic(userId),
      this.countCoParticipants({
        userId,
        exceptActionId: own?.id ?? null,
        actionIds: inPeriod && [...inPeriod],
      }),
    ]);
    const tasks = countMemberTasks(
      feed
        .filter(
          (action) =>
            action.id !== own?.id &&
            !action.onboarding &&
            (inPeriod === null || inPeriod.has(action.id)),
        )
        .map((action) => ({ status: action.status, viewer: action.viewer })),
    );
    return {
      [MemberStat.TasksCompleted]: tasks.completed,
      [MemberStat.TasksAssigned]: tasks.assigned,
      [MemberStat.CoParticipants]: coParticipants,
    };
  }

  private async actionIdsOpenedIn(
    period: MemberStatsPeriod,
  ): Promise<Set<number>> {
    const rows = await this.dataSource.query<{ actionId: number }[]>(
      `SELECT "actionId" FROM (
         SELECT "actionId", (date AT TIME ZONE $3)::date AS opened
         FROM action_event
         WHERE "newStatus" = $4 AND "deletedAt" IS NULL
       ) phase
       WHERE ($1::date IS NULL OR opened >= $1::date)
         AND ($2::date IS NULL OR opened <= $2::date)`,
      [
        period.from ?? null,
        period.to ?? null,
        DEFAULT_TIME_ZONE,
        ActionStatus.MemberAction,
      ],
    );
    return new Set(rows.map((row) => row.actionId));
  }

  private async countCoParticipants(params: {
    userId: number;
    exceptActionId: number | null;
    /** Null counts every action. */
    actionIds: number[] | null;
  }): Promise<number> {
    const [row] = await this.dataSource.query<{ count: number }[]>(
      `SELECT count(DISTINCT other."userId")::int AS count
       FROM ${sqlCoCompletions({ userId: "$1", exceptActionId: "$2" })}
         AND ($3::int[] IS NULL OR mine."actionId" = ANY($3))
         AND EXISTS (
           SELECT 1 FROM "user" u
           WHERE u.id = other."userId" AND u."deletedAt" IS NULL
         )`,
      [params.userId, params.exceptActionId, params.actionIds],
    );
    return row?.count ?? 0;
  }
}

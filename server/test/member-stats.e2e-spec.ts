import { ActionActivityType } from "@alliance/common/actionActivity";
import { MemberStat } from "@alliance/common/forms/member-stats";
import { ActionActivityService } from "../src/actions/action-activity.service";
import { Action } from "../src/actions/entities/action.entity";
import { MemberStatsService } from "../src/actions/member-stats.service";
import { TasksModule } from "../src/tasks/tasks.module";
import {
  addDays,
  cohortDecisionFixtures,
  type CohortDecisionFixtures,
  saveLiveCohortDecisions,
} from "./cohort-decision-fixtures";
import { closeTestApp, createTestApp, TestContext } from "./e2e-test-utils";

describe("Member stats (e2e)", () => {
  let ctx: TestContext;
  let createUser: CohortDecisionFixtures["createUser"];
  let createAction: CohortDecisionFixtures["createAction"];
  let cleanUp: CohortDecisionFixtures["cleanUp"];

  const now = new Date();

  beforeAll(async () => {
    ctx = await createTestApp([TasksModule]);
    ({ createUser, createAction, cleanUp } = cohortDecisionFixtures(ctx));
  }, 50000);

  afterEach(() => cleanUp());

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  const record = (params: {
    userId: number;
    actionId: number;
    type: ActionActivityType;
  }) =>
    ctx.app
      .get(ActionActivityService)
      .createActionActivity({ ...params, adminCreated: true });

  it("counts required tasks and the members who completed the same ones", async () => {
    const signedAt = addDays(now, -60);
    const [member, peer, withdrawer, stranger] = await Promise.all([
      createUser({ signedAt }),
      createUser({ signedAt }),
      createUser({ signedAt }),
      createUser({ signedAt }),
    ]);
    const closed = { start: addDays(now, -30), deadline: addDays(now, -20) };
    const done = await createAction(closed);
    const missed = await createAction(closed);
    const optional = await createAction(closed);
    await ctx.dataSource
      .getRepository(Action)
      .update({ id: optional.id }, { optional: true });
    const openDone = await createAction({
      start: addDays(now, -2),
      deadline: addDays(now, 5),
    });
    await createAction({ start: addDays(now, -2), deadline: addDays(now, 5) });
    await saveLiveCohortDecisions(ctx);

    await record({
      userId: member.id,
      actionId: done.id,
      type: ActionActivityType.USER_COMPLETED,
    });
    await record({
      userId: member.id,
      actionId: optional.id,
      type: ActionActivityType.USER_COMPLETED,
    });
    await record({
      userId: member.id,
      actionId: openDone.id,
      type: ActionActivityType.USER_COMPLETED,
    });
    await record({
      userId: peer.id,
      actionId: done.id,
      type: ActionActivityType.USER_COMPLETED,
    });
    await record({
      userId: peer.id,
      actionId: openDone.id,
      type: ActionActivityType.USER_COMPLETED,
    });
    await record({
      userId: withdrawer.id,
      actionId: done.id,
      type: ActionActivityType.USER_COMPLETED,
    });
    await record({
      userId: withdrawer.id,
      actionId: done.id,
      type: ActionActivityType.USER_WONT_COMPLETE,
    });
    await record({
      userId: stranger.id,
      actionId: missed.id,
      type: ActionActivityType.USER_COMPLETED,
    });

    expect(
      await ctx.app.get(MemberStatsService).computeForUser(member.id),
    ).toEqual({
      [MemberStat.TasksCompleted]: 2,
      [MemberStat.TasksAssigned]: 3,
      [MemberStat.CoParticipants]: 1,
    });
  });

  it("gives a new member zeros", async () => {
    const member = await createUser({ signedAt: addDays(now, -1) });

    expect(
      await ctx.app.get(MemberStatsService).computeForUser(member.id),
    ).toEqual({
      [MemberStat.TasksCompleted]: 0,
      [MemberStat.TasksAssigned]: 0,
      [MemberStat.CoParticipants]: 0,
    });
  });
});

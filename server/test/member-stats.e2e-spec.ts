import { ActionActivityType } from "@alliance/common/actionActivity";
import { MemberStat } from "@alliance/common/forms/member-stats";
import request from "supertest";
import { ActionActivityService } from "../src/actions/action-activity.service";
import { ActionStatus } from "../src/actions/entities/action-event.entity";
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
    const missed = await createAction({
      ...closed,
      then: ActionStatus.OfficeAction,
    });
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
      await ctx.app.get(MemberStatsService).computeForUser({
        userId: member.id,
        formId: null,
      }),
    ).toEqual({
      [MemberStat.TasksCompleted]: 2,
      [MemberStat.TasksAssigned]: 3,
      [MemberStat.CoParticipants]: 1,
    });
  });

  it("leaves out onboarding tasks and the asking form's own", async () => {
    const signedAt = addDays(now, -60);
    const [member, peer, onboarded, reviewer] = await Promise.all([
      createUser({ signedAt }),
      createUser({ signedAt }),
      createUser({ signedAt }),
      createUser({ signedAt }),
    ]);
    const closed = { start: addDays(now, -30), deadline: addDays(now, -20) };
    const project = await createAction(closed);
    const onboarding = await createAction(closed);
    const review = await createAction({
      start: addDays(now, -2),
      deadline: addDays(now, 5),
    });
    const actions = ctx.dataSource.getRepository(Action);
    const { body: form } = await request(ctx.app.getHttpServer())
      .post("/tasks/createForm")
      .set("Authorization", `Bearer ${ctx.adminAccessToken}`)
      .send({ title: "Review", schema: { pages: [], outputViews: [] } })
      .expect(201);
    await actions.update({ id: onboarding.id }, { onboarding: true });
    await actions.update({ id: review.id }, { taskFormId: form.id });
    await saveLiveCohortDecisions(ctx);
    const complete = (userId: number, actionId: number) =>
      record({ userId, actionId, type: ActionActivityType.USER_COMPLETED });
    await complete(member.id, project.id);
    await complete(member.id, onboarding.id);
    await complete(peer.id, project.id);
    await complete(onboarded.id, onboarding.id);
    await complete(reviewer.id, review.id);

    const stats = () =>
      ctx.app
        .get(MemberStatsService)
        .computeForUser({ userId: member.id, formId: form.id });
    const before = await stats();
    expect(before).toEqual({
      [MemberStat.TasksCompleted]: 1,
      [MemberStat.TasksAssigned]: 1,
      [MemberStat.CoParticipants]: 1,
    });
    await complete(member.id, review.id);
    expect(await stats()).toEqual(before);
    await actions.update({ id: review.id }, { taskFormId: null });
  });

  it("gives a new member zeros", async () => {
    const member = await createUser({ signedAt: addDays(now, -1) });

    expect(
      await ctx.app.get(MemberStatsService).computeForUser({
        userId: member.id,
        formId: null,
      }),
    ).toEqual({
      [MemberStat.TasksCompleted]: 0,
      [MemberStat.TasksAssigned]: 0,
      [MemberStat.CoParticipants]: 0,
    });
  });
});

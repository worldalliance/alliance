import { ActionActivityType } from "@alliance/common/actionActivity";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import {
  MemberStat,
  type MemberStatsPeriod,
} from "@alliance/common/forms/member-stats";
import { JwtService } from "@nestjs/jwt";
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
import {
  closeTestApp,
  createTestApp,
  signAccessToken,
  TestContext,
} from "./e2e-test-utils";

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
        period: undefined,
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
      ctx.app.get(MemberStatsService).computeForUser({
        userId: member.id,
        formId: form.id,
        period: undefined,
      });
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

  it("counts only tasks that opened within the period, both days included", async () => {
    const signedAt = new Date("2026-01-01");
    const [member, early, late] = await Promise.all([
      createUser({ signedAt }),
      createUser({ signedAt }),
      createUser({ signedAt }),
    ]);
    const deadline = new Date("2026-03-20");
    // 23:30 on March 10th and 00:30 on the 12th in Los Angeles.
    const first = await createAction({
      start: new Date("2026-03-11T06:30Z"),
      deadline,
    });
    const last = await createAction({
      start: new Date("2026-03-12T07:30Z"),
      deadline,
    });
    await saveLiveCohortDecisions(ctx);
    const complete = (userId: number, actionId: number) =>
      record({ userId, actionId, type: ActionActivityType.USER_COMPLETED });
    await complete(member.id, first.id);
    await complete(member.id, last.id);
    await complete(early.id, first.id);
    await complete(late.id, last.id);

    const completed = async (period: MemberStatsPeriod) => {
      const stats = await ctx.app
        .get(MemberStatsService)
        .computeForUser({ userId: member.id, formId: null, period });
      return [
        stats[MemberStat.TasksCompleted],
        stats[MemberStat.CoParticipants],
      ];
    };
    expect(await completed({})).toEqual([2, 2]);
    expect(await completed({ from: "2026-03-10", to: "2026-03-12" })).toEqual([
      2, 2,
    ]);
    expect(await completed({ to: "2026-03-11" })).toEqual([1, 1]);
    expect(await completed({ from: "2026-03-11" })).toEqual([1, 1]);
    expect(await completed({ from: "2026-03-11", to: "2026-03-11" })).toEqual([
      0, 0,
    ]);
  });

  it("saves the stats, over the form's period, with a submitted response", async () => {
    const member = await createUser({ signedAt: new Date("2026-01-01") });
    const deadline = new Date("2026-03-20");
    const before = await createAction({
      start: new Date("2026-02-10T20:00Z"),
      deadline,
    });
    const within = await createAction({
      start: new Date("2026-03-10T20:00Z"),
      deadline,
    });
    const review = await createAction({
      start: addDays(now, -2),
      deadline: addDays(now, 5),
    });
    await saveLiveCohortDecisions(ctx);
    for (const { id } of [before, within]) {
      await record({
        userId: member.id,
        actionId: id,
        type: ActionActivityType.USER_COMPLETED,
      });
    }
    const schema: FormSchema = {
      pages: [
        {
          id: "p1",
          fields: [
            { id: "why", type: "input", kind: "textarea", label: "Why" },
          ],
        },
      ],
      outputViews: [],
      variables: [
        {
          name: "done",
          inputs: {
            done: { kind: "memberStat", stat: MemberStat.TasksCompleted },
          },
          formula: "done",
        },
      ],
      memberStatsPeriod: { from: "2026-03-01" },
    };
    const { body: form } = await request(ctx.app.getHttpServer())
      .post("/tasks/createForm")
      .set("Authorization", `Bearer ${ctx.adminAccessToken}`)
      .send({ title: "Review", schema })
      .expect(201);
    const actions = ctx.dataSource.getRepository(Action);
    await actions.update({ id: review.id }, { taskFormId: form.id });

    const { body: response } = await request(ctx.app.getHttpServer())
      .post(`/tasks/submitForm/${form.id}`)
      .set(
        "Authorization",
        `Bearer ${signAccessToken(ctx.app.get(JwtService), member)}`,
      )
      .send({
        answers: { why: "Because" },
        formSnapshotId: form.formSnapshotId,
        actionId: review.id,
        deviceType: "desktop",
      })
      .expect(201);
    expect(response.memberStats).toEqual({
      [MemberStat.TasksCompleted]: 1,
      [MemberStat.TasksAssigned]: 1,
      [MemberStat.CoParticipants]: 0,
    });
    await actions.update({ id: review.id }, { taskFormId: null });
  });

  it("gives a new member zeros", async () => {
    const member = await createUser({ signedAt: addDays(now, -1) });

    expect(
      await ctx.app.get(MemberStatsService).computeForUser({
        userId: member.id,
        formId: null,
        period: undefined,
      }),
    ).toEqual({
      [MemberStat.TasksCompleted]: 0,
      [MemberStat.TasksAssigned]: 0,
      [MemberStat.CoParticipants]: 0,
    });
  });
});

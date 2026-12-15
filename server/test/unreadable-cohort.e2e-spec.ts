import { ActionActivityType } from "@alliance/common/actionActivity";
import { ExceptionEvent } from "@alliance/common/analytics";
import type { CohortExpression } from "@alliance/common/cohort-expression";
import { Logger } from "@nestjs/common";
import request from "supertest";
import type { Repository } from "typeorm";
import { ActionParticipantsService } from "../src/actions/action-participants.service";
import { CohortDecisionService } from "../src/actions/cohort-decision.service";
import { CohortDecisionWorker } from "../src/actions/cohort-decision.worker";
import type { ActionDto } from "../src/actions/dto/action.dto";
import type { AdminActionDto } from "../src/actions/dto/admin-action.dto";
import { ActionActivity } from "../src/actions/entities/action-activity.entity";
import { ActionCohortDecision } from "../src/actions/entities/action-cohort-decision.entity";
import { ActionSuite } from "../src/actions/entities/action-suite.entity";
import { Action, VisibilityMode } from "../src/actions/entities/action.entity";
import { CohortDecisionReason } from "../src/actions/entities/cohort-decision-reason";
import { FollowUpForm } from "../src/actions/entities/follow-up-form.entity";
import { Project } from "../src/actions/entities/project.entity";
import { PosthogService } from "../src/posthog/posthog.service";
import { SuitePartitionsModule } from "../src/suite-partitions/suite-partitions.module";
import { SuitePartitionsService } from "../src/suite-partitions/suite-partitions.service";
import { TasksModule } from "../src/tasks/tasks.module";
import type { User } from "../src/user/entities/user.entity";
import {
  addDays,
  cohortDecisionFixtures,
  type CohortDecisionFixtures,
} from "./cohort-decision-fixtures";
import {
  closeTestApp,
  createFormWithSnapshot,
  createTestApp,
  signAccessToken,
  type TestContext,
} from "./e2e-test-utils";

const BOGUS = { type: "bogus" };

describe("Unreadable stored cohorts (e2e)", () => {
  let ctx: TestContext;
  let service: CohortDecisionService;
  let actionRepo: Repository<Action>;
  let decisionRepo: Repository<ActionCohortDecision>;
  let followUpRepo: Repository<FollowUpForm>;
  let fixtures: CohortDecisionFixtures;

  const now = new Date();
  const signedAt = addDays(now, -30);
  const open = { start: addDays(now, -1), deadline: addDays(now, 3) };

  beforeAll(async () => {
    ctx = await createTestApp([TasksModule, SuitePartitionsModule]);
    service = ctx.app.get(CohortDecisionService);
    actionRepo = ctx.dataSource.getRepository(Action);
    decisionRepo = ctx.dataSource.getRepository(ActionCohortDecision);
    followUpRepo = ctx.dataSource.getRepository(FollowUpForm);
    fixtures = cohortDecisionFixtures(ctx);
  }, 50000);

  let logError: jest.SpyInstance;
  beforeEach(() => {
    logError = jest
      .spyOn(Logger.prototype, "error")
      .mockImplementation(() => {});
  });

  afterEach(async () => {
    logError.mockRestore();
    await followUpRepo.query("DELETE FROM follow_up_form");
    await fixtures.cleanUp();
  });

  afterAll(() => closeTestApp(ctx.app));

  const breakCohort = (action: Action) =>
    actionRepo.update(action.id, { cohortExpression: BOGUS });

  const createBroken = async (dates = open) => {
    const action = await fixtures.createAction(dates);
    await breakCohort(action);
    return action;
  };

  const addFollowUp = async (action: Action, cohortExpression: object) => {
    const { form } = await createFormWithSnapshot(ctx.dataSource, {
      title: "Follow-up",
      schema: { pages: [] },
    });
    return followUpRepo.save(
      followUpRepo.create({
        actionId: action.id,
        formId: form.id,
        startDate: addDays(now, -1),
        cohortExpression,
      }),
    );
  };

  const asAdmin = (req: request.Test) =>
    req.set("Authorization", `Bearer ${ctx.adminAccessToken}`);
  const server = () => ctx.app.getHttpServer();

  const feed = async (user: User) =>
    (
      await request(server())
        .get("/actions/loggedIn")
        .set("Authorization", `Bearer ${signAccessToken(ctx.jwtService, user)}`)
        .expect(200)
    ).body as ActionDto[];

  it("sends admins the stored cohort, in the list and on the task", async () => {
    const broken = await createBroken();
    const healthy = await fixtures.createAction(open);
    await addFollowUp(healthy, BOGUS);

    const list: AdminActionDto[] = (
      await asAdmin(request(server()).get("/actions/all")).expect(200)
    ).body;
    const one: AdminActionDto = (
      await asAdmin(
        request(server()).get(`/actions/adminslug/${broken.id}`),
      ).expect(200)
    ).body;

    expect(one.cohortExpression).toEqual(BOGUS);
    const listed = new Map(list.map((action) => [action.id, action]));
    expect(listed.get(broken.id)?.cohortExpression).toEqual(BOGUS);
    expect(
      listed
        .get(healthy.id)
        ?.followUpForms.map((form) => form.cohortExpression),
    ).toEqual([BOGUS]);
  });

  it("lets an admin replace it", async () => {
    const broken = await createBroken();

    await asAdmin(request(server()).patch(`/actions/${broken.id}`))
      .send({ cohortExpression: { type: "AllMembers" } })
      .expect(200);

    const saved = await actionRepo.findOneByOrFail({ id: broken.id });
    expect(saved.cohortExpression).toEqual({ type: "AllMembers" });
  });

  it("hides only the task and follow-up form whose access needs the cohort", async () => {
    const member = await fixtures.createUser({ signedAt });
    const healthy = await fixtures.createAction(open);
    await addFollowUp(healthy, BOGUS);
    const publicTask = await createBroken();
    const cohortOnly = await createBroken();
    await actionRepo.update(cohortOnly.id, {
      visibilityMode: VisibilityMode.ParticipatingGroups,
    });

    const actions = new Map(
      (await feed(member)).map((action) => [action.id, action]),
    );

    expect([...actions.keys()].sort((a, b) => a - b)).toEqual(
      [healthy.id, publicTask.id].sort((a, b) => a - b),
    );
    expect(actions.get(healthy.id)?.shouldParticipate).toBe(true);
    expect(actions.get(healthy.id)?.followUpForms).toEqual([]);
    expect(actions.get(publicTask.id)?.shouldParticipate).toBe(false);
  });

  it("keeps a member admitted by a saved decision", async () => {
    const member = await fixtures.createUser({ signedAt });
    const action = await fixtures.createAction(open);
    await actionRepo.update(action.id, {
      visibilityMode: VisibilityMode.ParticipatingGroups,
    });
    await service.resolveAll(now);
    await breakCohort(action);

    const [listed] = await feed(member);

    expect(listed.id).toBe(action.id);
    expect(listed.shouldParticipate).toBe(true);
  });

  it("decides the other tasks, and the broken one once it is repaired", async () => {
    const member = await fixtures.createUser({ signedAt });
    const healthy = await fixtures.createAction(open);
    const broken = await createBroken();

    await service.resolveAll(now);
    await feed(member);

    expect(
      (await fixtures.decisionsFor(healthy.id)).get(member.id),
    ).toMatchObject({ included: true });
    expect((await fixtures.decisionsFor(broken.id)).size).toBe(0);

    await actionRepo.update(broken.id, {
      cohortExpression: { type: "AllMembers" },
    });
    await service.resolveAll(now);

    expect(
      (await fixtures.decisionsFor(broken.id)).get(member.id),
    ).toMatchObject({ included: true });
  });

  // Onboarding keeps the read task's enrollment open past its deadline, so the
  // reader reaches its cohort by evaluating it.
  it.each([false, true])(
    "never reads NOT over an unreadable cohort as everyone (onboarding %p)",
    async (onboarding) => {
      // Held to the broken task, so only its cohort decides whether they missed it.
      const member = await fixtures.createUser({
        signedAt: onboarding ? addDays(now, -4) : signedAt,
      });
      const broken = await createBroken({
        start: addDays(now, -5),
        deadline: addDays(now, -2),
      });
      await actionRepo.update(broken.id, { onboarding });
      // Decisions for someone else, or the pass would backfill it instead.
      const other = await fixtures.createUser({ signedAt });
      await decisionRepo.save({
        actionId: broken.id,
        userId: other.id,
        included: true,
        reason: CohortDecisionReason.Backfill,
        resolvedAt: now,
      });
      const notMissed: CohortExpression = {
        type: "NOT",
        child: { type: "MissedActionDeadline", actionId: broken.id },
      };
      const reader = await fixtures.createAction({
        ...open,
        cohortExpression: notMissed,
      });

      const logWarn = jest
        .spyOn(Logger.prototype, "warn")
        .mockImplementation(() => {});
      await service.resolveAll(now);
      const listed = (await feed(member)).find(({ id }) => id === reader.id);

      expect(logError).not.toHaveBeenCalled();
      expect(logWarn).not.toHaveBeenCalledWith(
        expect.stringContaining("Skipped deciding cohort"),
      );
      logWarn.mockRestore();
      expect((await fixtures.decisionsFor(reader.id)).size).toBe(0);
      expect(listed?.shouldParticipate).toBe(false);
      await asAdmin(request(server()).post("/actions/evaluate-cohort"))
        .send({ expression: notMissed })
        .expect(400);
    },
  );

  describe("a condition reading an unreadable cohort", () => {
    let member: User;
    let missed: CohortExpression;
    let broken: Action;

    beforeEach(async () => {
      member = await fixtures.createUser({ signedAt });
      broken = await createBroken({
        start: addDays(now, -5),
        deadline: addDays(now, -2),
      });
      missed = { type: "MissedActionDeadline", actionId: broken.id };
    });

    const expectAccess = async (
      cohortExpression: CohortExpression,
      shown: boolean,
    ) => {
      const healthy = await fixtures.createAction(open);
      const followUp = await addFollowUp(healthy, cohortExpression);
      const reader = await fixtures.createAction({ ...open, cohortExpression });

      const listed = new Map(
        (await feed(member)).map((action) => [action.id, action]),
      );

      expect(
        listed.get(healthy.id)?.followUpForms?.map(({ id }) => id),
      ).toEqual(shown ? [followUp.id] : []);
      expect(listed.get(reader.id)?.shouldParticipate).toBe(shown);
      expect((await fixtures.decisionsFor(reader.id)).size).toBe(0);
    };

    it("leaves access open where another condition grants it, in either order", async () => {
      const all: CohortExpression = { type: "AllMembers" };
      await expectAccess({ type: "OR", children: [missed, all] }, true);
      await expectAccess({ type: "OR", children: [all, missed] }, true);
    });

    it("hides what depends on it", () =>
      expectAccess({ type: "NOT", child: missed }, false));

    it("leaves access open to a member who completed the task it reads", async () => {
      await ctx.dataSource.getRepository(ActionActivity).save({
        actionId: broken.id,
        userId: member.id,
        type: ActionActivityType.USER_COMPLETED,
      });
      await expectAccess({ type: "NOT", child: missed }, true);
    });

    it("leaves access open to a member whose prerequisites for that task are unresolved", async () => {
      const prerequisite = await fixtures.createAction(open);
      await actionRepo.update(broken.id, {
        prerequisiteActionIds: [prerequisite.id],
      });
      await expectAccess({ type: "NOT", child: missed }, true);
    });
  });

  it("counts the other tasks' participants", async () => {
    await fixtures.createUser({ signedAt });
    await createBroken();
    const healthy = await fixtures.createAction(open);
    await service.resolveAll(now);

    await ctx.app.get(ActionParticipantsService).reloadAllActionUsersJoined();

    expect(
      (await actionRepo.findOneByOrFail({ id: healthy.id })).usersJoined,
    ).toBe(1);
  });

  it("refuses to delete a task the cohort may name", async () => {
    const broken = await createBroken();
    const other = await fixtures.createAction(open);

    const res = await asAdmin(
      request(server()).delete(`/actions/${other.id}`),
    ).expect(400);

    expect(res.body.message).toContain(`A cohort of "${broken.name}"`);
  });

  it("refuses to copy it to a project's next step", async () => {
    const projectRepo = ctx.dataSource.getRepository(Project);
    const project = await projectRepo.save({ name: "Project" });
    const broken = await createBroken();
    await actionRepo.update(broken.id, { project: { id: project.id } });

    await asAdmin(request(server()).post(`/projects/${project.id}/actions`))
      .send({ name: "Next", shortDescription: "Next" })
      .expect(400);

    expect(await actionRepo.countBy({ project: { id: project.id } })).toBe(1);
  });

  it("refuses to partition its suite", async () => {
    const suite = await ctx.dataSource
      .getRepository(ActionSuite)
      .save({ name: "Suite" });
    const broken = await createBroken({
      start: addDays(now, 2),
      deadline: addDays(now, 5),
    });
    await actionRepo.update(broken.id, { suite: { id: suite.id } });
    // Scheduled suites are refused for that alone.
    await actionRepo.query(
      `DELETE FROM action_event WHERE "actionId" = ${broken.id}`,
    );

    await expect(
      ctx.app
        .get(SuitePartitionsService)
        .convert({ suiteId: suite.id, userId: ctx.adminUserId }),
    ).rejects.toThrow(
      `the cohort of "${broken.name}" can't be read. Fix its stored data first.`,
    );
  });

  it("reports every broken row in one exception", async () => {
    const broken = await createBroken();
    const healthy = await fixtures.createAction(open);
    const form = await addFollowUp(healthy, BOGUS);
    const capture = jest
      .spyOn(ctx.app.get(PosthogService), "captureException")
      .mockImplementation(() => {});

    try {
      await ctx.app.get(CohortDecisionWorker).logDivergences();

      expect(capture).toHaveBeenCalledTimes(1);
      const [{ event, error }] = capture.mock.calls[0];
      expect(event).toBe(ExceptionEvent.StoredCohortUnreadable);
      expect(error.message).toContain(`action ${broken.id} (`);
      expect(error.message).toContain(`follow-up form ${form.id} (`);
      expect(error.message).not.toContain(`action ${healthy.id} (`);
    } finally {
      capture.mockRestore();
    }
  });
});

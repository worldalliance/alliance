import { ActionActivityType } from "@alliance/common/actionActivity";
import { getRepositoryToken } from "@nestjs/typeorm";
import request from "supertest";
import type { Repository } from "typeorm";
import { ActionActivityService } from "../src/actions/action-activity.service";
import { ActionParticipantsService } from "../src/actions/action-participants.service";
import { CohortResolutionSession } from "../src/actions/cohort-resolution-session";
import { UndecidedMembers } from "../src/actions/cohort-resolver.service";
import { ActionActivity } from "../src/actions/entities/action-activity.entity";
import { ActionCohortDecision } from "../src/actions/entities/action-cohort-decision.entity";
import { Action, parseAction } from "../src/actions/entities/action.entity";
import { ProjectTask } from "../src/actions/entities/project-task.entity";
import { Project } from "../src/actions/entities/project.entity";
import {
  UserAwayRange,
  UserAwayRangeReason,
} from "../src/user/entities/user-away-range.entity";
import { UserService } from "../src/user/user.service";
import {
  addDays,
  cohortDecisionFixtures,
  type CohortDecisionFixtures,
  saveLiveCohortDecisions,
} from "./cohort-decision-fixtures";
import { closeTestApp, createTestApp, TestContext } from "./e2e-test-utils";

describe("Action.usersJoined recomputation (e2e)", () => {
  let ctx: TestContext;
  let fixtures: CohortDecisionFixtures;
  let participants: ActionParticipantsService;

  const now = new Date();

  beforeAll(async () => {
    ctx = await createTestApp([]);
    fixtures = cohortDecisionFixtures(ctx);
    participants = ctx.app.get(ActionParticipantsService);
  }, 50000);

  afterEach(async () => {
    jest.restoreAllMocks();
    await ctx.dataSource.query("DELETE FROM user_away_range");
    await fixtures.cleanUp();
    await ctx.dataSource.query("DELETE FROM project");
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  const setUp = async () => {
    const { createUser, createAction } = fixtures;
    const signedAt = addDays(now, -30);
    const plain = await createUser({ signedAt });
    const away = await createUser({ signedAt });
    const withdrawn = await createUser({ signedAt });
    const completedOutsideCohort = await createUser({
      signedAt,
      tagged: false,
    });
    const savedExcluded = await createUser({ signedAt });
    const savedAdmitted = await createUser({ signedAt, tagged: false });
    await createUser({});

    const open = await createAction({
      start: addDays(now, -10),
      deadline: addDays(now, 3),
    });
    const notStartedWindow = {
      start: addDays(now, 5),
      deadline: addDays(now, 10),
    };
    const notStarted = await createAction(notStartedWindow);
    const notStartedTwin = await createAction(notStartedWindow);
    await saveLiveCohortDecisions(ctx);
    const decisions = ctx.dataSource.getRepository(ActionCohortDecision);
    await decisions.update(
      { actionId: open.id, userId: savedExcluded.id },
      { included: false },
    );
    await decisions.update(
      { actionId: open.id, userId: savedAdmitted.id },
      { included: true },
    );
    await ctx.dataSource.getRepository(UserAwayRange).save({
      userId: away.id,
      startDate: addDays(now, -5),
      endDate: addDays(now, -4),
      reason: UserAwayRangeReason.VACATION,
    });
    const activities = ctx.app.get(ActionActivityService);
    for (const [user, type] of [
      [withdrawn, ActionActivityType.USER_WONT_COMPLETE],
      [completedOutsideCohort, ActionActivityType.USER_COMPLETED],
    ] as const) {
      await activities.createActionActivity({
        actionId: open.id,
        userId: user.id,
        type,
        adminCreated: true,
      });
    }
    return {
      open,
      notStarted,
      notStartedTwin,
      expected: {
        [open.id]: [plain, completedOutsideCohort, savedAdmitted],
        [notStarted.id]: [plain, away, withdrawn, savedExcluded],
        [notStartedTwin.id]: [plain, away, withdrawn, savedExcluded],
      },
    };
  };

  const fullLoadParticipantIds = async (
    actionId: number,
    undecided = UndecidedMembers.Outside,
  ) =>
    participants.findParticipantIdsForActions(
      [
        parseAction(
          await ctx.dataSource.getRepository(Action).findOneOrFail({
            where: { id: actionId },
            relations: { events: true, activities: true },
          }),
        ),
      ],
      { session: new CohortResolutionSession(), undecided },
    );

  const storedCounts = async () =>
    Object.fromEntries(
      (
        await ctx.dataSource
          .getRepository(Action)
          .find({ select: { id: true, usersJoined: true } })
      ).map((action) => [action.id, action.usersJoined]),
    );

  it("stores the counts the per-action, fully loaded path computes", async () => {
    const { expected } = await setUp();
    await ctx.dataSource.query(`UPDATE action SET "usersJoined" = -1`);

    await participants.reloadAllActionUsersJoined();
    const all = await storedCounts();
    await ctx.dataSource.query(`UPDATE action SET "usersJoined" = -1`);
    for (const actionId of Object.keys(expected).map(Number)) {
      await participants.reloadUsersJoinedForAction(actionId);
    }
    const single = await storedCounts();
    const reference = Object.fromEntries(
      await Promise.all(
        Object.keys(expected).map(async (id) => [
          Number(id),
          (await fullLoadParticipantIds(Number(id))).get(Number(id))!.sort(),
        ]),
      ),
    );

    const expectedIds = Object.fromEntries(
      Object.entries(expected).map(([id, users]) => [
        Number(id),
        users.map((user) => user.id).sort(),
      ]),
    );
    const expectedCounts = Object.fromEntries(
      Object.entries(expected).map(([id, users]) => [Number(id), users.length]),
    );
    expect({ reference, all, single }).toEqual({
      reference: expectedIds,
      all: expectedCounts,
      single: expectedCounts,
    });
  });

  it.each([
    { undecided: UndecidedMembers.Outside, countsUndecided: false },
    { undecided: UndecidedMembers.LiveWhileOpen, countsUndecided: true },
  ])(
    "keeps saved decisions and counts an open action's undecided member only when reading them live ($undecided)",
    async ({ undecided, countsUndecided }) => {
      const { open, expected } = await setUp();
      const undecidedMember = await fixtures.createUser({
        signedAt: addDays(now, -30),
      });

      const ids = await fullLoadParticipantIds(open.id, undecided);

      expect(ids.get(open.id)!.sort()).toEqual(
        [...expected[open.id], ...(countsUndecided ? [undecidedMember] : [])]
          .map((user) => user.id)
          .sort(),
      );
    },
  );

  it("counts a project task's members once across its variants", async () => {
    const signedAt = addDays(now, -30);
    await fixtures.createUser({ signedAt });
    await fixtures.createUser({ signedAt });
    const window = { start: addDays(now, -2), deadline: addDays(now, 5) };
    const first = await fixtures.createAction(window);
    const second = await fixtures.createAction(window);
    await saveLiveCohortDecisions(ctx);
    const project = await ctx.dataSource
      .getRepository(Project)
      .save({ name: "Shared" });
    const tasks = ctx.dataSource.getRepository(ProjectTask);
    const task = await tasks.save({ projectId: project.id, name: "Shared" });
    await ctx.dataSource
      .getRepository(Action)
      .update([first.id, second.id], { projectTaskId: task.id });

    await participants.reloadAllActionUsersJoined();
    const perAction = (
      await ctx.dataSource
        .getRepository(Action)
        .findOneByOrFail({ id: first.id })
    ).usersJoined;
    expect(perAction).toBeGreaterThan(0);
    expect((await tasks.findOneByOrFail({ id: task.id })).membersJoined).toBe(
      perAction,
    );

    await tasks.query(`UPDATE project_task SET "membersJoined" = 0`);
    await participants.reloadUsersJoinedForAction(second.id);
    expect((await tasks.findOneByOrFail({ id: task.id })).membersJoined).toBe(
      perAction,
    );
  });

  it("leaves a closed action's undecided member out when reading undecided members live", async () => {
    const signedAt = addDays(now, -30);
    const decided = await fixtures.createUser({ signedAt });
    const closed = await fixtures.createAction({
      start: addDays(now, -10),
      deadline: addDays(now, -1),
    });
    await saveLiveCohortDecisions(ctx, [closed.id]);
    await fixtures.createUser({ signedAt });

    const ids = await fullLoadParticipantIds(
      closed.id,
      UndecidedMembers.LiveWhileOpen,
    );

    expect(ids.get(closed.id)).toEqual([decided.id]);
  });

  it("loads the roster projection on the single-action path", async () => {
    const { open } = await setUp();
    const userService = ctx.app.get(UserService);
    const fullLoad = jest.spyOn(userService, "findActiveUsersWithTags");
    const rosterLoad = jest.spyOn(userService, "findActiveUsersForRoster");

    await participants.reloadUsersJoinedForAction(open.id);

    expect({
      fullLoads: fullLoad.mock.calls.length,
      rosterLoads: rosterLoad.mock.calls.length,
    }).toEqual({ fullLoads: 0, rosterLoads: 1 });
  });

  it.each([UndecidedMembers.Outside, UndecidedMembers.LiveWhileOpen])(
    "loads the saved decisions of every action in one query (%s)",
    async (undecided) => {
      const { open } = await setUp();
      const second = await fixtures.createAction({
        start: addDays(now, -10),
        deadline: addDays(now, 3),
      });
      await saveLiveCohortDecisions(ctx, [second.id]);
      const decisionFind = jest.spyOn(
        ctx.app.get<Repository<ActionCohortDecision>>(
          getRepositoryToken(ActionCohortDecision),
        ),
        "find",
      );
      const actions = await ctx.dataSource.getRepository(Action).find({
        where: [{ id: open.id }, { id: second.id }],
        relations: { events: true },
      });

      await participants.findParticipantIdsForActions(
        actions.map(parseAction),
        { undecided },
      );

      expect(decisionFind.mock.calls.length).toBe(1);
    },
  );

  it("loads the user population once per sweep", async () => {
    const { open, notStarted, notStartedTwin } = await setUp();
    await ctx.dataSource.query(`UPDATE action SET "usersJoined" = -1`);
    const userService = ctx.app.get(UserService);
    const fullLoad = jest.spyOn(userService, "findActiveUsersWithTags");
    const rosterLoad = jest.spyOn(userService, "findActiveUsersForRoster");

    await participants.reloadAllActionUsersJoined();
    await participants.reloadAllActionUsersJoined();

    expect({
      fullLoads: fullLoad.mock.calls.length,
      rosterLoads: rosterLoad.mock.calls.length,
      stored: await storedCounts(),
    }).toEqual({
      fullLoads: 0,
      rosterLoads: 2,
      stored: { [open.id]: 3, [notStarted.id]: 4, [notStartedTwin.id]: 4 },
    });
  });

  /** Lands `usersJoined` from a computation that started after the one under
   * test, while that one is reading its inputs. */
  const publishNewerWhileComputing = (params: {
    actionId: number;
    usersJoined: number;
  }) => {
    const activities = ctx.app.get<Repository<ActionActivity>>(
      getRepositoryToken(ActionActivity),
    );
    const find = activities.find.bind(activities);
    jest.spyOn(activities, "find").mockImplementationOnce(async (options) => {
      await ctx.dataSource.query(
        `UPDATE action SET "usersJoined" = $2,
           "usersJoinedComputation" =
             nextval(pg_get_serial_sequence('action', 'usersJoinedComputation'))
         WHERE id = $1`,
        [params.actionId, params.usersJoined],
      );
      return find(options);
    });
  };

  it("keeps a newer computation's count over the sweep's, even the count the sweep read", async () => {
    const { open, notStarted } = await setUp();
    await ctx.dataSource.query(`UPDATE action SET "usersJoined" = -1`);
    publishNewerWhileComputing({ actionId: open.id, usersJoined: -1 });

    await participants.reloadAllActionUsersJoined();

    const stored = await storedCounts();
    expect([stored[open.id], stored[notStarted.id]]).toEqual([-1, 4]);
  });

  it("keeps a newer computation's count over a single action's", async () => {
    const { open } = await setUp();
    publishNewerWhileComputing({ actionId: open.id, usersJoined: 99 });

    await participants.reloadUsersJoinedForAction(open.id);

    expect((await storedCounts())[open.id]).toBe(99);
  });

  it("keeps a newer sweep's count over a single action's, even when the sweep changed nothing", async () => {
    const { open, expected } = await setUp();
    await participants.reloadAllActionUsersJoined();
    const activities = ctx.app.get<Repository<ActionActivity>>(
      getRepositoryToken(ActionActivity),
    );
    const withdrawal = await activities.save({
      actionId: open.id,
      userId: expected[open.id][0].id,
      type: ActionActivityType.USER_WONT_COMPLETE,
    });
    const find = activities.find.bind(activities);
    jest.spyOn(activities, "find").mockImplementationOnce(async (options) => {
      const seen = await find(options);
      await activities.delete(withdrawal.id);
      await participants.reloadAllActionUsersJoined();
      return seen;
    });

    await participants.reloadUsersJoinedForAction(open.id);

    expect((await storedCounts())[open.id]).toBe(3);
  });

  it("doesn't restore a stale count when an admin saves the action", async () => {
    const { open } = await setUp();
    const actions = ctx.app.get<Repository<Action>>(getRepositoryToken(Action));
    const findOne = actions.findOne.bind(actions);
    const stored = () => actions.findOneByOrFail({ id: open.id });
    let reloaded: Action | undefined;
    jest.spyOn(actions, "findOne").mockImplementationOnce(async (options) => {
      const loaded = await findOne(options);
      await participants.reloadUsersJoinedForAction(open.id);
      reloaded = await stored();
      return loaded;
    });
    await ctx.dataSource.query(`UPDATE action SET "usersJoined" = -1`);

    await request(ctx.app.getHttpServer())
      .patch(`/actions/${open.id}`)
      .set("Authorization", `Bearer ${ctx.adminAccessToken}`)
      .send({ name: "Renamed" })
      .expect(200);

    const saved = await stored();
    expect(saved.usersJoined).toBe(3);
    expect(saved.usersJoinedComputation).toBe(reloaded?.usersJoinedComputation);
  });

  it("lets recomputations land on an imported action", async () => {
    const { open } = await setUp();
    await ctx.dataSource.query(
      `UPDATE action SET "usersJoinedComputation" = 9000000000000 WHERE id = $1`,
      [open.id],
    );
    const admin = (req: request.Test) =>
      req.set("Authorization", `Bearer ${ctx.adminAccessToken}`);
    const exported = await admin(
      request(ctx.app.getHttpServer()).get(`/actions/export/${open.id}`),
    ).expect(200);

    const imported = await admin(
      request(ctx.app.getHttpServer()).post("/actions/pasteJson"),
    )
      .send({ body: JSON.stringify(exported.body) })
      .expect(201);
    await ctx.dataSource.query(
      `UPDATE action SET "usersJoined" = -1 WHERE id = $1`,
      [imported.body.id],
    );

    await participants.reloadUsersJoinedForAction(imported.body.id);

    expect((await storedCounts())[imported.body.id]).toBe(0);
  });
});

import { ActionActivityType } from "@alliance/common/actionActivity";
import { subDays } from "date-fns";
import request from "supertest";
import type { Repository } from "typeorm";
import { ActionActivityService } from "../src/actions/action-activity.service";
import { ActionSuspensionService } from "../src/actions/action-suspension.service";
import { ActionActivity } from "../src/actions/entities/action-activity.entity";
import {
  ActionEvent,
  ActionStatus,
} from "../src/actions/entities/action-event.entity";
import { ActionSuite } from "../src/actions/entities/action-suite.entity";
import {
  Action,
  ActionAvailability,
  VisibilityMode,
} from "../src/actions/entities/action.entity";
import { NewMemberSequence } from "../src/actions/entities/new-member-sequence.entity";
import {
  ContractEvent,
  ContractEventType,
} from "../src/user/entities/contract-event.entity";
import { addDays, saveLiveCohortDecisions } from "./cohort-decision-fixtures";
import {
  closeTestApp,
  createTestApp,
  giveActiveContract,
  type TestContext,
} from "./e2e-test-utils";

describe("Evergreen tasks (e2e)", () => {
  let ctx: TestContext;
  let actionRepo: Repository<Action>;
  let eventRepo: Repository<ActionEvent>;
  let suiteRepo: Repository<ActionSuite>;
  let activityRepo: Repository<ActionActivity>;

  const server = () => ctx.app.getHttpServer();
  const asAdmin = (req: request.Test) =>
    req.set("Authorization", `Bearer ${ctx.adminAccessToken}`);
  const asMember = (req: request.Test) =>
    req.set("Authorization", `Bearer ${ctx.accessToken}`);

  /** A launched action in its own suite, with a deadline and a later staff event. */
  const createWeekly = async (params: {
    name: string;
    launchedAt: Date;
    suite?: ActionSuite;
  }) => {
    const suite =
      params.suite ?? (await suiteRepo.save({ name: `${params.name} suite` }));
    const action = await actionRepo.save({
      name: params.name,
      category: [],
      body: "Body",
      suite,
      visibilityMode: VisibilityMode.Public,
      cohortExpression: { type: "Tag", tagId: ctx.defaultTag.id },
    });
    await eventRepo.save(
      [
        [ActionStatus.MemberAction, 0],
        [ActionStatus.Resolution, 7],
        [ActionStatus.OfficeAction, 9],
      ].map(([newStatus, days]) =>
        eventRepo.create({
          title: `${newStatus}`,
          description: "",
          newStatus: newStatus as ActionStatus,
          date: addDays(params.launchedAt, days as number),
          action,
        }),
      ),
    );
    return action;
  };

  const makeAlwaysOn = (actionId: number) =>
    asAdmin(request(server()).put(`/actions/${actionId}/availability`)).send({
      availability: ActionAvailability.AlwaysOn,
    });

  const setSequence = (
    firstActionId: number | null,
    secondActionId: number | null,
  ) =>
    asAdmin(request(server()).put("/new-member-sequence")).send({
      firstActionId,
      secondActionId,
    });

  const signContract = (date: Date) =>
    ctx.dataSource.getRepository(ContractEvent).save({
      user: { id: ctx.testUserId },
      type: ContractEventType.SIGNED,
      date,
      contract: { id: ctx.defaultContractId },
    });

  const viewerOf = async (actionId: number) =>
    (
      await asMember(request(server()).get(`/actions/slug/${actionId}`)).expect(
        200,
      )
    ).body.viewer;

  beforeAll(async () => {
    ctx = await createTestApp([]);
    actionRepo = ctx.dataSource.getRepository(Action);
    eventRepo = ctx.dataSource.getRepository(ActionEvent);
    suiteRepo = ctx.dataSource.getRepository(ActionSuite);
    activityRepo = ctx.dataSource.getRepository(ActionActivity);
  });

  afterEach(async () => {
    await activityRepo.query(
      "DELETE FROM new_member_sequence; DELETE FROM action_activity; DELETE FROM contract_event; DELETE FROM action_cohort_decision",
    );
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  it("makes a past task always-on: no deadline, out of its suite, open to members who join later", async () => {
    const action = await createWeekly({
      name: "Write to your council",
      launchedAt: subDays(new Date(), 30),
    });

    const res = await makeAlwaysOn(action.id).expect(200);
    expect(res.body.availability).toBe(ActionAvailability.AlwaysOn);
    expect(res.body.status).toBe(ActionStatus.MemberAction);
    const remaining = await eventRepo.find({
      where: { action: { id: action.id } },
    });
    expect(remaining.map((event) => event.newStatus)).toEqual([
      ActionStatus.MemberAction,
    ]);
    expect(
      (await actionRepo.findOne({
        where: { id: action.id },
        relations: { suite: true },
      }))!.suite,
    ).toBeNull();

    await giveActiveContract(ctx, ctx.testUserId);
    expect(await viewerOf(action.id)).toMatchObject({
      assigned: true,
      optional: true,
      optionalReason: "always_on",
      deadlineAt: null,
      canComplete: true,
    });

    const suite = await suiteRepo.save({ name: "Another week" });
    await asAdmin(request(server()).patch(`/actions/${action.id}`))
      .send({ suiteId: suite.id })
      .expect(400);
  });

  it("refuses onboarding and unlaunched actions", async () => {
    const onboarding = await actionRepo.save({
      name: "Finish setting up",
      category: [],
      body: "Body",
      onboarding: true,
    });
    await makeAlwaysOn(onboarding.id).expect(400);
    const unlaunched = await actionRepo.save({
      name: "Not yet",
      category: [],
      body: "Body",
    });
    await makeAlwaysOn(unlaunched.id).expect(400);
  });

  it("relaunches an always-on task back into the queue of members who did it", async () => {
    const action = await createWeekly({
      name: "Sign the petition",
      launchedAt: subDays(new Date(), 30),
    });
    await asAdmin(
      request(server()).post(`/actions/${action.id}/relaunch`),
    ).expect(400);
    await makeAlwaysOn(action.id).expect(200);
    await giveActiveContract(ctx, ctx.testUserId);
    await activityRepo.save({
      actionId: action.id,
      userId: ctx.testUserId,
      type: ActionActivityType.USER_COMPLETED,
      createdAt: subDays(new Date(), 1),
    });
    expect((await viewerOf(action.id)).relation).toBe("completed");

    const res = await asAdmin(
      request(server()).post(`/actions/${action.id}/relaunch`),
    ).expect(201);
    expect(res.body.relaunchedAt).toHaveLength(1);
    expect((await viewerOf(action.id)).relation).toBe("none");
  });

  it("accepts a member's repeat completion of an always-on task only", async () => {
    const activities = ctx.app.get(ActionActivityService);
    const weekly = await createWeekly({
      name: "Weekly",
      launchedAt: subDays(new Date(), 1),
    });
    const evergreen = await createWeekly({
      name: "Evergreen",
      launchedAt: subDays(new Date(), 30),
    });
    await makeAlwaysOn(evergreen.id).expect(200);
    await giveActiveContract(ctx, ctx.testUserId);
    await saveLiveCohortDecisions(ctx, [weekly.id, evergreen.id]);

    for (const _ of [1, 2]) {
      await activities.completeAction(evergreen.id, ctx.testUserId, {
        repeat: true,
      });
    }
    expect(
      await activityRepo.countBy({
        actionId: evergreen.id,
        type: ActionActivityType.USER_COMPLETED,
      }),
    ).toBe(2);
    expect(
      (await actionRepo.findOneByOrFail({ id: evergreen.id })).usersCompleted,
    ).toBe(1);

    await activities.completeAction(weekly.id, ctx.testUserId, {
      repeat: true,
    });
    await expect(
      activities.completeAction(weekly.id, ctx.testUserId, { repeat: true }),
    ).rejects.toThrow("Activity already exists");
  });

  it("sets the new-member sequence from always-on picks and keeps when it was first configured", async () => {
    const weekly = await createWeekly({
      name: "Weekly pick",
      launchedAt: subDays(new Date(), 1),
    });
    const [first, second] = await Promise.all(
      ["First", "Second"].map((name) =>
        createWeekly({ name, launchedAt: subDays(new Date(), 30) }),
      ),
    );
    await makeAlwaysOn(first.id).expect(200);
    await makeAlwaysOn(second.id).expect(200);

    await setSequence(first.id, weekly.id).expect(400);
    await setSequence(first.id, first.id).expect(400);
    const partial = await setSequence(first.id, null).expect(200);
    expect(partial.body.firstConfiguredAt).toBeNull();

    const set = await setSequence(first.id, second.id).expect(200);
    const configuredAt: unknown = set.body.firstConfiguredAt;
    expect(set.body).toMatchObject({
      firstAction: { id: first.id, name: "First" },
      secondAction: { id: second.id, name: "Second" },
      firstConfiguredAt: expect.any(String),
    });
    const swapped = await setSequence(second.id, first.id).expect(200);
    expect(swapped.body.firstConfiguredAt).toBe(configuredAt);

    await asAdmin(request(server()).put(`/actions/${first.id}/availability`))
      .send({ availability: ActionAvailability.Weekly })
      .expect(400);
    expect(
      (await asAdmin(request(server()).get("/new-member-sequence")).expect(200))
        .body.firstAction.id,
    ).toBe(second.id);
  });

  it("holds a new member to the earliest undone sequence task and makes the weekly task optional", async () => {
    const weekly = await createWeekly({
      name: "This week",
      launchedAt: subDays(new Date(), 2),
    });
    const [first, second] = await Promise.all(
      ["Start here", "Then this"].map((name) =>
        createWeekly({ name, launchedAt: subDays(new Date(), 30) }),
      ),
    );
    await makeAlwaysOn(first.id).expect(200);
    await makeAlwaysOn(second.id).expect(200);
    await setSequence(first.id, second.id).expect(200);
    await ctx.dataSource
      .getRepository(NewMemberSequence)
      .update({ id: 1 }, { firstConfiguredAt: subDays(new Date(), 10) });
    await signContract(subDays(new Date(), 5));

    expect(await viewerOf(first.id)).toMatchObject({
      optional: false,
      sequenceStep: 1,
    });
    expect(await viewerOf(second.id)).toMatchObject({
      optional: true,
      optionalReason: "always_on",
      sequenceStep: 2,
    });
    expect(await viewerOf(weekly.id)).toMatchObject({
      optional: true,
      optionalReason: "new_member_sequence",
    });

    await activityRepo.save({
      actionId: first.id,
      userId: ctx.testUserId,
      type: ActionActivityType.USER_COMPLETED,
    });
    expect(await viewerOf(second.id)).toMatchObject({ optional: false });
    await activityRepo.save({
      actionId: second.id,
      userId: ctx.testUserId,
      type: ActionActivityType.USER_COMPLETED,
    });
    expect(await viewerOf(weekly.id)).toMatchObject({
      optional: false,
      optionalReason: null,
      sequenceStep: null,
    });
  });

  it("lets the sequence task alone miss or satisfy a week for a member on it", async () => {
    const suspension = ctx.app.get(ActionSuspensionService);
    const configuredAt = subDays(new Date(), 60);
    const [first, second] = await Promise.all(
      ["Seq one", "Seq two"].map((name) =>
        createWeekly({ name, launchedAt: subDays(new Date(), 70) }),
      ),
    );
    await makeAlwaysOn(first.id).expect(200);
    await makeAlwaysOn(second.id).expect(200);
    await setSequence(first.id, second.id).expect(200);
    await ctx.dataSource
      .getRepository(NewMemberSequence)
      .update({ id: 1 }, { firstConfiguredAt: configuredAt });
    await signContract(subDays(new Date(), 50));
    const weekOne = await createWeekly({
      name: "Week one",
      launchedAt: subDays(new Date(), 40),
    });
    const weekTwo = await createWeekly({
      name: "Week two",
      launchedAt: subDays(new Date(), 30),
    });
    await saveLiveCohortDecisions(ctx);
    await activityRepo.save([
      {
        actionId: weekOne.id,
        userId: ctx.testUserId,
        type: ActionActivityType.USER_COMPLETED,
        createdAt: subDays(new Date(), 38),
      },
      {
        actionId: first.id,
        userId: ctx.testUserId,
        type: ActionActivityType.USER_COMPLETED,
        createdAt: subDays(new Date(), 28),
      },
    ]);

    const outcomes = await suspension.findClosedSuiteOutcomes(new Date());
    const missed = (actionId: number) =>
      outcomes
        .find((suite) => suite.actions.some((a) => a.id === actionId))
        ?.missedActionIdsByUser.get(ctx.testUserId);
    expect(missed(weekOne.id)).toEqual([first.id]);
    expect(missed(weekTwo.id)).toEqual([]);
  });
});

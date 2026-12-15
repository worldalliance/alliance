import { setEnv } from "@alliance/common/set-env";
import { BadRequestException } from "@nestjs/common";
import { milliseconds } from "date-fns";
import { secondsInHour } from "date-fns/constants";
import {
  ActionEvent,
  ActionStatus,
} from "src/actions/entities/action-event.entity";
import { ActionSuite } from "src/actions/entities/action-suite.entity";
import { Action } from "src/actions/entities/action.entity";
import {
  ReminderCohortType,
  ReminderGroup,
  ReminderGroupTimingMode,
} from "src/actions/entities/reminder-group.entity";
import { Community } from "src/community/entities/community.entity";
import { ActionEventNotifWorker } from "src/notifs/action-event-notif.worker";
import { ActionEventReminderService } from "src/notifs/action-event-reminder.service";
import { ActionEventNotif } from "src/notifs/entities/action-event-notif.entity";
import { ReminderGroupService } from "src/notifs/reminder-group.service";
import {
  ContractEvent,
  ContractEventType,
} from "src/user/entities/contract-event.entity";
import { UserAwayRange } from "src/user/entities/user-away-range.entity";
import { User } from "src/user/entities/user.entity";
import { saveLiveCohortDecisions } from "./cohort-decision-fixtures";
import {
  closeTestApp,
  createTestApp,
  stubExpoClient,
  TestContext,
} from "./e2e-test-utils";

describe("reminders for unlaunched and archived tasks (e2e)", () => {
  let ctx: TestContext;
  const previousSendDevNotifs = process.env.SEND_DEV_NOTIFS;

  const fromNow = (duration: Parameters<typeof milliseconds>[0]) =>
    new Date(Date.now() + milliseconds(duration));
  const launched = () => fromNow({ hours: -1 });
  const unlaunched = () => fromNow({ days: 1 });

  const createSuite = () =>
    ctx.dataSource.getRepository(ActionSuite).save({ name: "Suite" });

  const createTask = async (params: {
    name: string;
    launch: Date;
    suite?: ActionSuite;
    archived?: boolean;
  }) => {
    const { name, launch, suite, archived = false } = params;
    const action = await ctx.dataSource.getRepository(Action).save({
      name,
      category: [],
      body: "Body",
      shortDescription: "Short",
      suite,
      archived,
      cohortExpression: { type: "Tag", tagId: ctx.defaultTag.id },
    });
    const [memberEvent] = await ctx.dataSource.getRepository(ActionEvent).save([
      {
        title: `${name} member`,
        description: "Member phase",
        newStatus: ActionStatus.MemberAction,
        date: launch,
        action,
      },
      {
        title: `${name} deadline`,
        description: "Office phase",
        newStatus: ActionStatus.OfficeAction,
        date: fromNow({ days: 2 }),
        action,
      },
    ]);
    return { action, memberEvent };
  };

  const reminderFields = {
    name: "Reminder",
    timingMode: ReminderGroupTimingMode.Absolute,
    cohortType: ReminderCohortType.AllUncompleted,
    emailSubject: "Subject",
    emailMessage: "Body",
    textMessage: "#{n} left",
    pushMessage: "Push",
    useSuiteTaskCount: true,
    excludeOptionalActions: false,
    excludePreviouslyNotified: false,
  };

  /** Due five minutes ago; saved past the service, which refuses one before launch. */
  const createDueReminder = (
    memberActionEvent: ActionEvent,
    overrides: Partial<ReminderGroup> = {},
  ) =>
    ctx.dataSource.getRepository(ReminderGroup).save({
      ...reminderFields,
      memberActionEvent,
      sendAtAbsolute: fromNow({ minutes: -5 }),
      allSent: false,
      ...overrides,
    });

  const dispatch = async () => {
    await saveLiveCohortDecisions(ctx);
    await ctx.app.get(ActionEventNotifWorker).dispatchDueNotifs();
    const notifs = await ctx.dataSource.getRepository(ActionEventNotif).find({
      where: { user: { id: ctx.testUserId } },
      relations: { mms: true },
    });
    return notifs.map((notif) => notif.mms?.body);
  };

  /** Dispatches with `change` made between planning the batch and sending it. */
  const dispatchAfterPlanning = async (change: () => Promise<unknown>) => {
    const reminders = ctx.app.get(ActionEventReminderService);
    const evaluate = reminders.evaluateNotifications.bind(reminders);
    let planned = 0;
    const spy = jest
      .spyOn(reminders, "evaluateNotifications")
      .mockImplementationOnce(async (start, end) => {
        const plans = await evaluate(start, end);
        planned = plans.length;
        await change();
        return plans;
      });
    try {
      const sent = await dispatch();
      expect(planned).toBeGreaterThan(0);
      return sent;
    } finally {
      spy.mockRestore();
    }
  };

  const archive = (action: Action) =>
    ctx.dataSource.getRepository(Action).update(action.id, { archived: true });

  const signContract = (userId: number) =>
    ctx.dataSource.getRepository(ContractEvent).save({
      user: { id: userId },
      type: ContractEventType.SIGNED,
      date: fromNow({ days: -120 }),
      automatic: false,
      contractId: ctx.defaultContractId,
    });

  beforeAll(async () => {
    setEnv("SEND_DEV_NOTIFS", "1");
    ctx = await createTestApp([]);
    stubExpoClient(ctx);
    await ctx.dataSource.getRepository(User).update(ctx.testUserId, {
      emailByDefault: false,
      textByDefault: true,
      pushByDefault: false,
      phoneNumber: "+14155550100",
    });
    await signContract(ctx.testUserId);
    const users = ctx.dataSource.getRepository(User);
    const member = await users.save(
      users.create({
        email: "group-member@example.com",
        password: "pass",
        name: "Group Member",
        tags: [ctx.defaultTag],
        emailByDefault: false,
        textByDefault: false,
      }),
    );
    await signContract(member.id);
    await ctx.dataSource.getRepository(Community).save({
      name: "Group",
      description: "Group",
      leaders: [{ id: ctx.testUserId }],
      users: [{ id: ctx.testUserId }, { id: member.id }],
    });
  });

  beforeEach(async () => {
    for (const table of [
      "message_tracking",
      "action_event_notif",
      "reminder_group",
      "action_event",
      "action",
      "action_suite",
      "user_away_range",
    ]) {
      await ctx.dataSource.query(`DELETE FROM ${table}`);
    }
  });

  afterAll(async () => {
    setEnv("SEND_DEV_NOTIFS", previousSendDevNotifs);
    await closeTestApp(ctx.app);
  });

  it("holds a reminder until launch when the member has another live task", async () => {
    await createTask({ name: "Unrelated", launch: launched() });
    const { memberEvent } = await createTask({
      name: "Task",
      launch: unlaunched(),
    });
    await createDueReminder(memberEvent, { useSuiteTaskCount: false });

    expect(await dispatch()).toEqual([]);

    await ctx.dataSource
      .getRepository(ActionEvent)
      .update(memberEvent.id, { date: fromNow({ minutes: -1 }) });
    expect(await dispatch()).toEqual(["2 left"]);
  });

  it("holds a reminder until launch when a task in the suite is live", async () => {
    const suite = await createSuite();
    await createTask({ name: "Live", launch: launched(), suite });
    const { memberEvent } = await createTask({
      name: "Task",
      launch: unlaunched(),
      suite,
    });
    await createDueReminder(memberEvent, { actionSuite: suite });

    expect(await dispatch()).toEqual([]);
  });

  it("holds a group leads reminder until launch", async () => {
    const suite = await createSuite();
    const { memberEvent } = await createTask({
      name: "Task",
      launch: unlaunched(),
      suite,
    });
    await createDueReminder(memberEvent, {
      actionSuite: suite,
      cohortType: ReminderCohortType.GroupLeadsWithUncompleted,
    });

    expect(await dispatch()).toEqual([]);
  });

  it("previews a reminder due before launch only if launch comes while it can still send", async () => {
    const { memberEvent } = await createTask({
      name: "Task",
      launch: unlaunched(),
    });
    const lost = await createDueReminder(memberEvent);
    const late = await createDueReminder(memberEvent, {
      sendAtAbsolute: new Date(
        memberEvent.date.getTime() - milliseconds({ hours: 1 }),
      ),
    });
    await saveLiveCohortDecisions(ctx);
    const reminders = ctx.app.get(ActionEventReminderService);

    expect(await reminders.findNotificationPlansForGroup(lost.id)).toEqual([]);
    const plans = await reminders.findNotificationPlansForGroup(late.id);
    expect(plans.length).toBeGreaterThan(0);
    for (const plan of plans) {
      expect(plan.scheduledFor).toEqual(memberEvent.date);
    }
  });

  it("schedules a held reminder in any window that contains its launch", async () => {
    const launch = fromNow({ hours: 2 });
    const { memberEvent } = await createTask({ name: "Task", launch });
    await createDueReminder(memberEvent, {
      sendAtAbsolute: fromNow({ hours: 1 }),
    });
    await saveLiveCohortDecisions(ctx);
    const reminders = ctx.app.get(ActionEventReminderService);
    const scheduledTimes = async (startMinutes: number, endMinutes: number) => {
      const entries = await reminders.getNotificationSchedule(
        fromNow({ minutes: startMinutes }),
        fromNow({ minutes: endMinutes }),
      );
      return [...new Set(entries.map((e) => e.scheduledFor.getTime()))];
    };

    expect(await scheduledTimes(0, 180)).toEqual([launch.getTime()]);
    expect(await scheduledTimes(90, 180)).toEqual([launch.getTime()]);
    expect(await scheduledTimes(0, 90)).toEqual([]);
    expect(await scheduledTimes(150, 180)).toEqual([]);
  });

  it("skips a group lead who is away by the launch a reminder was held for", async () => {
    const { memberEvent } = await createTask({
      name: "Task",
      launch: fromNow({ minutes: -1 }),
    });
    await createDueReminder(memberEvent, {
      cohortType: ReminderCohortType.GroupLeadsWithUncompleted,
      textMessage: "#{nmembers} behind",
    });
    const awayRanges = ctx.dataSource.getRepository(UserAwayRange);
    const away = await awayRanges.save({
      userId: ctx.testUserId,
      startDate: fromNow({ minutes: -3 }),
      endDate: fromNow({ days: 1 }),
    });

    expect(await dispatch()).toEqual([]);

    await awayRanges.delete(away.id);
    expect(await dispatch()).toEqual(["1 behind"]);
  });

  it("refuses to create or update a reminder that would send before launch", async () => {
    const { memberEvent } = await createTask({
      name: "Task",
      launch: unlaunched(),
    });
    const service = ctx.app.get(ReminderGroupService);
    const fromDeadline = (hours: number) => ({
      ...reminderFields,
      timingMode: ReminderGroupTimingMode.FromDeadline,
      sendAtSecondsFromDeadline: hours * secondsInHour,
    });

    await expect(
      service.createReminderGroup(memberEvent.id, fromDeadline(30)),
    ).rejects.toThrow(BadRequestException);

    const saved = await service.createReminderGroup(
      memberEvent.id,
      fromDeadline(6),
    );
    await expect(
      service.updateReminderGroup(saved.id, fromDeadline(30)),
    ).rejects.toThrow(BadRequestException);
  });

  it("stops an archived task's reminders", async () => {
    await createTask({ name: "Unrelated", launch: launched() });
    const { memberEvent } = await createTask({
      name: "Task",
      launch: launched(),
      archived: true,
    });
    await createDueReminder(memberEvent, { useSuiteTaskCount: false });
    await createDueReminder(memberEvent, {
      cohortType: ReminderCohortType.GroupLeadsWithUncompleted,
    });

    expect(await dispatch()).toEqual([]);
  });

  it("stops a reminder whose task is archived after dispatch planned it", async () => {
    await createTask({ name: "Unrelated", launch: launched() });
    const { action, memberEvent } = await createTask({
      name: "Task",
      launch: launched(),
    });
    await createDueReminder(memberEvent, { useSuiteTaskCount: false });

    expect(await dispatchAfterPlanning(() => archive(action))).toEqual([]);
  });

  it("holds a reminder whose launch is postponed after dispatch planned it", async () => {
    await createTask({ name: "Unrelated", launch: launched() });
    const { memberEvent } = await createTask({
      name: "Task",
      launch: launched(),
    });
    await createDueReminder(memberEvent, { useSuiteTaskCount: false });
    const setLaunch = (date: Date) =>
      ctx.dataSource.getRepository(ActionEvent).update(memberEvent.id, {
        date,
      });

    expect(await dispatchAfterPlanning(() => setLaunch(unlaunched()))).toEqual(
      [],
    );

    await setLaunch(fromNow({ minutes: -1 }));
    expect(await dispatch()).toEqual(["2 left"]);
  });

  it("replans a suite's reminders when one of its tasks is archived after dispatch planned them", async () => {
    const suite = await createSuite();
    const { action, memberEvent } = await createTask({
      name: "Archived",
      launch: launched(),
      suite,
    });
    const live = await createTask({ name: "Live", launch: launched(), suite });
    await createDueReminder(memberEvent, { actionSuite: suite });
    await createDueReminder(memberEvent, {
      actionSuite: suite,
      cohortType: ReminderCohortType.GroupLeadsWithUncompleted,
      textMessage: "#{nmembers} behind",
    });

    expect(await dispatchAfterPlanning(() => archive(action))).toEqual([]);
    expect(await dispatchAfterPlanning(() => archive(live.action))).toEqual([]);

    await ctx.dataSource
      .getRepository(Action)
      .update(live.action.id, { archived: false });
    expect((await dispatch()).sort()).toEqual(["1 behind", "1 left"]);
  });

  it("stops a group leads reminder when the only required task is archived after dispatch planned it", async () => {
    const suite = await createSuite();
    const { action, memberEvent } = await createTask({
      name: "Required",
      launch: launched(),
      suite,
    });
    const optional = await createTask({
      name: "Optional",
      launch: launched(),
      suite,
    });
    await ctx.dataSource
      .getRepository(Action)
      .update(optional.action.id, { optional: true });
    await createDueReminder(memberEvent, {
      actionSuite: suite,
      cohortType: ReminderCohortType.GroupLeadsWithUncompleted,
      excludeOptionalActions: true,
      textMessage: "#{nmembers} behind",
    });

    expect(await dispatchAfterPlanning(() => archive(action))).toEqual([]);
    expect(await dispatch()).toEqual([]);
  });

  it("keeps reminding about a suite's other tasks when the task its reminder hangs on is archived", async () => {
    const suite = await createSuite();
    const { memberEvent } = await createTask({
      name: "Archived",
      launch: launched(),
      suite,
      archived: true,
    });
    const live = await createTask({ name: "Live", launch: launched(), suite });
    await createDueReminder(memberEvent, { actionSuite: suite });
    await createDueReminder(memberEvent, {
      actionSuite: suite,
      cohortType: ReminderCohortType.GroupLeadsWithUncompleted,
      textMessage: "#{nmembers} behind",
    });

    expect((await dispatch()).sort()).toEqual(["1 behind", "1 left"]);

    await ctx.dataSource.query("DELETE FROM message_tracking");
    await ctx.dataSource.query("DELETE FROM action_event_notif");
    await ctx.dataSource
      .getRepository(Action)
      .update(live.action.id, { archived: true });
    expect(await dispatch()).toEqual([]);
  });
});

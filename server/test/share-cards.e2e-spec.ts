import { ActionActivityType } from "@alliance/common/actionActivity";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import { MemberStat } from "@alliance/common/forms/member-stats";
import { DEFAULT_SHARE_CARD_BACKGROUNDS } from "@alliance/common/forms/share-card";
import { milliseconds } from "date-fns";
import type { CreateActionDto } from "src/actions/dto/action.dto";
import { ActionActivity } from "src/actions/entities/action-activity.entity";
import {
  ActionEvent,
  ActionStatus,
} from "src/actions/entities/action-event.entity";
import { Action, VisibilityMode } from "src/actions/entities/action.entity";
import { MemberStatsService } from "src/actions/member-stats.service";
import { Community } from "src/community/entities/community.entity";
import { ShareCardContentService } from "src/share-cards/share-card-content.service";
import { ShareCardsModule } from "src/share-cards/share-cards.module";
import { TasksModule } from "src/tasks/tasks.module";
import { ReferralSource, User } from "src/user/entities/user.entity";
import request from "supertest";
import {
  closeTestApp,
  createTestApp,
  type TestContext,
} from "./e2e-test-utils";

const schema: FormSchema = {
  pages: [
    {
      id: "p1",
      fields: [{ id: "why", type: "input", kind: "text", label: "Why" }],
    },
  ],
  outputViews: [],
  variables: [
    {
      name: "done",
      inputs: { done: { kind: "memberStat", stat: MemberStat.TasksCompleted } },
      formula: "done",
    },
  ],
  shareCard: {
    headline: "I completed #{done} tasks",
    caption: "with people around the world",
    callToAction: "Join me in 2027",
    backgrounds: DEFAULT_SHARE_CARD_BACKGROUNDS,
  },
};

describe("Share cards (e2e)", () => {
  let ctx: TestContext;
  const server = () => ctx.app.getHttpServer();
  const asMember = () => ({ Authorization: `Bearer ${ctx.accessToken}` });

  beforeAll(async () => {
    ctx = await createTestApp([TasksModule, ShareCardsModule]);
  }, 50000);

  afterEach(async () => {
    const run = (sql: string) => ctx.dataSource.query(sql);
    await run("DELETE FROM share_card");
    await run("DELETE FROM share_url");
    await run("DELETE FROM community_leaders_user");
    await run("DELETE FROM community_users_user");
    await run("DELETE FROM community");
    await run("DELETE FROM action_activity");
    await run("DELETE FROM form_response_draft");
    await run("DELETE FROM form_response");
    await run("DELETE FROM action");
    await run("DELETE FROM form");
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  const submit = async () => {
    const form = await request(server())
      .post("/tasks/createForm")
      .set("Authorization", `Bearer ${ctx.adminAccessToken}`)
      .send({ title: "Year in review", schema })
      .expect(201);
    const actionRepo = ctx.dataSource.getRepository(Action);
    const action = await actionRepo.save(
      actionRepo.create({
        name: "Year in review",
        category: [],
        body: "Body copy",
        shortDescription: "Short copy",
        isForumParticipationAction: false,
        shouldCompleteAfterDeadline: false,
        visibilityMode: VisibilityMode.Public,
        preventCompletion: false,
        optional: false,
        publicOnly: false,
        isContractSigningAction: false,
        onboarding: false,
        cohortExpression: { type: "Tag", tagId: ctx.defaultTag.id },
        taskFormId: form.body.id,
      } satisfies CreateActionDto),
    );
    await ctx.dataSource.getRepository(ActionEvent).save({
      title: "Member phase",
      description: "Member phase",
      newStatus: ActionStatus.MemberAction,
      date: new Date(Date.now() - milliseconds({ hours: 1 })),
      action,
    });
    await request(server())
      .post(`/tasks/submitForm/${form.body.id}`)
      .set(asMember())
      .send({
        answers: { why: "Because" },
        formSnapshotId: form.body.formSnapshotId,
        actionId: action.id,
        deviceType: "mobile",
      })
      .expect(201);
    return form.body.id as number;
  };

  const share = (formId: number, backgroundId: string) =>
    request(server())
      .post("/shareCards")
      .set(asMember())
      .send({ formId, backgroundId });

  it("previews, then gives each background shared its own fixed link and serves it publicly", async () => {
    const formId = await submit();

    const preview = await request(server())
      .get(`/shareCards/preview?formId=${formId}&backgroundId=solar`)
      .set(asMember())
      .expect(200);
    expect(preview.body.image).toMatch(/^data:image\/jpeg;base64,/);

    const first = await share(formId, "solar").expect(201);
    const other = await share(formId, "print").expect(201);
    const again = await share(formId, "solar").expect(201);
    expect(again.body).toEqual(first.body);
    expect(first.body.backgroundId).toBe("solar");
    expect(other.body.backgroundId).toBe("print");
    expect(other.body.url).not.toBe(first.body.url);

    const token = new URL(first.body.url).pathname.split("/").pop();
    const page = await request(server())
      .get(`/shareCards/${token}`)
      .expect(200);
    expect(page.body.inviteUrl).toContain("/signup");
    const image = await request(server())
      .get(`/shareCards/${token}/image.png`)
      .expect(200);
    expect(image.headers["content-type"]).toBe("image/png");
  });

  it("prepares the slow parts of a card before the member submits, for them to be reused after", async () => {
    const stats = jest.spyOn(ctx.app.get(MemberStatsService), "computeForUser");
    const formId = await submit();
    const prepare = (id: number) =>
      request(server())
        .post("/shareCards/prepare")
        .set(asMember())
        .send({ formId: id });
    try {
      stats.mockClear();
      await prepare(formId).expect(204);
      expect(stats).toHaveBeenCalledTimes(1);
      await request(server())
        .get(`/shareCards/preview?formId=${formId}&backgroundId=solar`)
        .set(asMember())
        .expect(200);
      expect(stats).toHaveBeenCalledTimes(1);

      // Opening the form again counts tasks finished since.
      await prepare(formId).expect(204);
      expect(stats).toHaveBeenCalledTimes(2);
      await prepare(0).expect(404);
    } finally {
      stats.mockRestore();
    }
  });

  it("draws a shared card from what it showed when shared, not from the member's current details", async () => {
    const formId = await submit();
    const shared = await share(formId, "solar").expect(201);
    const token = new URL(shared.body.url).pathname.split("/").pop();
    const users = ctx.dataSource.getRepository(User);
    const { name } = await users.findOneByOrFail({ id: ctx.testUserId });
    await users.update(ctx.testUserId, { name: "Renamed" });
    const content = jest.spyOn(ctx.app.get(ShareCardContentService), "content");
    try {
      await request(server()).get(`/shareCards/${token}/image.png`).expect(200);
      expect(content).not.toHaveBeenCalled();
      const [card] = await ctx.dataSource.query<{ memberName: string }[]>(
        `SELECT content->>'memberName' AS "memberName" FROM share_card`,
      );
      expect(card.memberName).toBe(name);
    } finally {
      content.mockRestore();
      await users.update(ctx.testUserId, { name });
    }
  });

  it("stops serving a card's image once the card is gone, even after the image was drawn", async () => {
    const formId = await submit();
    const shared = await share(formId, "solar").expect(201);
    const token = new URL(shared.body.url).pathname.split("/").pop();
    await request(server()).get(`/shareCards/${token}/image.png`).expect(200);

    // As deleting the member's account does.
    await ctx.dataSource.query(`DELETE FROM share_card WHERE token = $1`, [
      token,
    ]);
    await request(server()).get(`/shareCards/${token}/image.png`).expect(404);
  });

  it("links a group's leader's card into that group", async () => {
    const member = await ctx.dataSource
      .getRepository(User)
      .findOneByOrFail({ id: ctx.testUserId });
    const group = await ctx.dataSource.getRepository(Community).save({
      name: "Lisbon",
      description: "Lisbon",
      users: [member],
      leaders: [member],
    });
    const formId = await submit();

    const shared = await share(formId, "grass").expect(201);
    const token = new URL(shared.body.url).pathname.split("/").pop();
    const page = await request(server())
      .get(`/shareCards/${token}`)
      .expect(200);
    const sid = new URL(page.body.inviteUrl).searchParams.get("ref");
    const [link] = await ctx.dataSource.query(
      `SELECT "inviteAssignmentKind" AS kind, "inviteAssignmentCommunityId" AS "groupId"
       FROM share_url WHERE sid = $1`,
      [sid],
    );
    expect(link).toEqual({ kind: "community", groupId: group.id });
  });

  it("shows only the faces of co-participants who share their profile publicly", async () => {
    // The card's own task doesn't count, so they share an earlier one.
    const earlierFormId = await submit();
    const formId = await submit();
    const [{ id: actionId }] = await ctx.dataSource.query<{ id: number }[]>(
      `SELECT id FROM action WHERE "taskFormId" = $1`,
      [earlierFormId],
    );
    const users = ctx.dataSource.getRepository(User);
    for (const [name, shareInfoPublicly] of [
      ["Public", true],
      ["Private", false],
    ] as const) {
      const user = await users.save(
        users.create({
          email: `${name}@faces.example.com`,
          password: "pass",
          name,
          referralSource: ReferralSource.None,
          profilePicture: `${name}.webp`,
          shareInfoPublicly,
        }),
      );
      await ctx.dataSource.getRepository(ActionActivity).save({
        actionId,
        userId: user.id,
        type: ActionActivityType.USER_COMPLETED,
      });
    }

    const content = ctx.app.get(ShareCardContentService);
    const card = await content.content({
      shared: await content.latestResponse({ formId, userId: ctx.testUserId }),
      userId: ctx.testUserId,
    });
    expect(card.faces.map(({ name }) => name)).toEqual(["Public"]);

    // A face who stops sharing publicly leaves cards already shared.
    const shared = await share(formId, "solar").expect(201);
    const token = new URL(shared.body.url).pathname.split("/").pop();
    const imageOf = async () =>
      (
        await request(server())
          .get(`/shareCards/${token}/image.png`)
          .expect(200)
      ).body;
    const withFace = await imageOf();
    await users.update(
      { email: "Public@faces.example.com" },
      { shareInfoPublicly: false },
    );
    const withoutFace = await imageOf();
    expect(Buffer.compare(withFace, withoutFace)).not.toBe(0);
    await users.update(
      { email: "Public@faces.example.com" },
      { shareInfoPublicly: true },
    );
    expect(Buffer.compare(await imageOf(), withFace)).toBe(0);
    await ctx.dataSource.query(
      `DELETE FROM "user" WHERE email LIKE '%@faces.example.com'`,
    );
  });

  it("refuses a background the card doesn't offer, and a token nobody shared", async () => {
    const formId = await submit();
    await share(formId, "plaid").expect(400);
    await request(server()).get("/shareCards/nobody").expect(404);
  });
});

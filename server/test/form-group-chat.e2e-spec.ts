import type {
  FormSchema,
  TextareaField,
} from "@alliance/common/forms/form-schema";
import { milliseconds } from "date-fns";
import type { CreateActionDto } from "src/actions/dto/action.dto";
import {
  ActionEvent,
  ActionStatus,
} from "src/actions/entities/action-event.entity";
import { Action, VisibilityMode } from "src/actions/entities/action.entity";
import { Community } from "src/community/entities/community.entity";
import { Conversation } from "src/messaging/entities/conversation.entity";
import { Message } from "src/messaging/entities/message.entity";
import { TasksModule } from "src/tasks/tasks.module";
import { User } from "src/user/entities/user.entity";
import request from "supertest";
import {
  closeTestApp,
  createTestApp,
  type TestContext,
} from "./e2e-test-utils";

const thanks: TextareaField = {
  id: "thanks",
  type: "input",
  kind: "textarea",
  label: "Thank your groupmates",
  postToGroupChat: true,
};

const schema: FormSchema = {
  pages: [{ id: "p1", fields: [thanks] }],
  outputViews: [],
};

describe("Posting answers to the group chat (e2e)", () => {
  let ctx: TestContext;
  const server = () => ctx.app.getHttpServer();

  beforeAll(async () => {
    ctx = await createTestApp([TasksModule]);
  }, 50000);

  afterEach(async () => {
    const run = (sql: string) => ctx.dataSource.query(sql);
    await run("DELETE FROM message");
    await run("DELETE FROM participant");
    await run("DELETE FROM conversation");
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

  const createGroup = async (name: string, createdAt: Date) => {
    const member = await ctx.dataSource
      .getRepository(User)
      .findOneByOrFail({ id: ctx.testUserId });
    const repo = ctx.dataSource.getRepository(Community);
    const group = await repo.save(
      repo.create({ name, description: name, users: [member] }),
    );
    await repo.update({ id: group.id }, { createdAt });
    return group;
  };

  const submit = async (answer: string, communityIds?: number[]) => {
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
    return request(server())
      .post(`/tasks/submitForm/${form.body.id}`)
      .set("Authorization", `Bearer ${ctx.accessToken}`)
      .send({
        answers: { thanks: answer },
        formSnapshotId: form.body.formSnapshotId,
        actionId: action.id,
        deviceType: "desktop" as const,
        groupChatDestinations: communityIds && [
          { fieldId: "thanks", communityIds },
        ],
      });
  };

  const messagesIn = (groupId: number) =>
    ctx.dataSource.getRepository(Message).find({
      where: { conversation: { community: { id: groupId } } },
      relations: { author: true },
    });

  it("posts the answer as the member to their earliest created group", async () => {
    const later = await createGroup("Later", new Date("2026-06-01"));
    const earliest = await createGroup("Earliest", new Date("2026-01-01"));

    expect((await submit("  Thank you all!  ")).status).toBe(201);

    const posted = await messagesIn(earliest.id);
    expect(posted.map((message) => [message.body, message.author?.id])).toEqual(
      [["Thank you all!", ctx.testUserId]],
    );
    expect(await messagesIn(later.id)).toEqual([]);
  });

  it("posts to every group the member chose that they are in, and only those", async () => {
    const earliest = await createGroup("Earliest", new Date("2026-01-01"));
    const second = await createGroup("Second", new Date("2026-02-01"));
    const third = await createGroup("Third", new Date("2026-03-01"));
    const repo = ctx.dataSource.getRepository(Community);
    const stranger = await repo.save(
      repo.create({ name: "Not mine", description: "", users: [] }),
    );

    await submit("Thanks", [second.id, third.id, stranger.id]);

    const counts = [earliest, second, third, stranger].map(
      async ({ id }) => (await messagesIn(id)).length,
    );
    expect(await Promise.all(counts)).toEqual([0, 1, 1, 0]);
  });

  it("posts nowhere when the member chose no group", async () => {
    const first = await createGroup("First", new Date("2026-01-01"));
    const second = await createGroup("Second", new Date("2026-02-01"));
    expect((await submit("Thanks", [])).status).toBe(201);
    expect(await messagesIn(first.id)).toEqual([]);
    expect(await messagesIn(second.id)).toEqual([]);
  });

  it("still saves the response of a member in no group", async () => {
    expect((await submit("Thanks")).status).toBe(201);
    expect(await ctx.dataSource.getRepository(Conversation).count()).toBe(0);
  });

  it("posts nothing for a blank answer", async () => {
    const group = await createGroup("Only", new Date("2026-01-01"));
    expect((await submit("   ")).status).toBe(201);
    expect(await messagesIn(group.id)).toEqual([]);
  });
});

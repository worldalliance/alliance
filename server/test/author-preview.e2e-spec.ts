import { ActionActivityType } from "@alliance/common/actionActivity";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import { milliseconds } from "date-fns";
import { ActionActivity } from "src/actions/entities/action-activity.entity";
import {
  ActionEvent,
  ActionStatus,
} from "src/actions/entities/action-event.entity";
import { Action, VisibilityMode } from "src/actions/entities/action.entity";
import { FollowUpForm } from "src/actions/entities/follow-up-form.entity";
import {
  Comment,
  CommentParentObject,
} from "src/forum/entities/comment.entity";
import { EditableContent } from "src/forum/entities/editablecontent.entity";
import { FormResponse } from "src/tasks/entities/formresponse.entity";
import { TasksModule } from "src/tasks/tasks.module";
import { User } from "src/user/entities/user.entity";
import request from "supertest";
import type { Repository } from "typeorm";
import type { ActionDto } from "../src/actions/dto/action.dto";
import {
  closeTestApp,
  createFormWithSnapshot,
  createTestApp,
  signAccessToken,
  type TestContext,
} from "./e2e-test-utils";

const formSchema: FormSchema = {
  pages: [
    {
      id: "page-1",
      fields: [
        {
          id: "answer",
          type: "input",
          kind: "textarea",
          label: "Answer",
          required: true,
        },
      ],
    },
  ],
  outputViews: [],
  aggregateViews: [],
};

const previewRefusal = {
  statusCode: 403,
  error: "Forbidden",
  message: "This action hasn't launched yet",
};

describe("Author preview (e2e)", () => {
  let ctx: TestContext;
  let actionRepo: Repository<Action>;
  let eventRepo: Repository<ActionEvent>;
  let activityRepo: Repository<ActionActivity>;
  let commentRepo: Repository<Comment>;
  let editableContentRepo: Repository<EditableContent>;
  let formResponseRepo: Repository<FormResponse>;
  let author: User;
  let authorToken: string;
  let adminAuthor: User;
  let adminAuthorToken: string;
  let otherToken: string;

  const server = () => ctx.app.getHttpServer();

  const futureMemberAction = {
    newStatus: ActionStatus.MemberAction,
    offsetMs: milliseconds({ days: 3 }),
  };
  const pastPlanned = {
    newStatus: ActionStatus.Planned,
    offsetMs: -milliseconds({ days: 1 }),
  };
  const pastMemberAction = {
    newStatus: ActionStatus.MemberAction,
    offsetMs: -milliseconds({ hours: 1 }),
  };

  // Restricted to the default tag, which the authors lack, so only authorship opens it for them.
  const createAction = async (params: {
    name: string;
    events: { newStatus: ActionStatus; offsetMs: number }[];
    authors?: User[];
    overrides?: Partial<Action>;
  }): Promise<Action> => {
    const action = await actionRepo.save(
      actionRepo.create({
        name: params.name,
        category: [],
        body: "Body",
        shortDescription: "Short",
        visibilityMode: VisibilityMode.ParticipatingGroups,
        cohortExpression: { type: "Tag", tagId: ctx.defaultTag.id },
        authors: params.authors ?? [author],
        ...params.overrides,
      }),
    );
    for (const { newStatus, offsetMs } of params.events) {
      await eventRepo.save(
        eventRepo.create({
          title: newStatus,
          description: "",
          newStatus,
          date: new Date(Date.now() + offsetMs),
          action,
        }),
      );
    }
    return action;
  };

  const open = (token: string, actionId: number) =>
    request(server())
      .get(`/actions/slug/${actionId}`)
      .set("Authorization", `Bearer ${token}`);

  const listed = async (token: string, actionId: number) => {
    const res = await request(server())
      .get("/actions/loggedIn")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    return (res.body as ActionDto[]).some((a) => a.id === actionId);
  };

  beforeAll(async () => {
    ctx = await createTestApp([TasksModule]);
    actionRepo = ctx.dataSource.getRepository(Action);
    eventRepo = ctx.dataSource.getRepository(ActionEvent);
    activityRepo = ctx.dataSource.getRepository(ActionActivity);
    commentRepo = ctx.dataSource.getRepository(Comment);
    editableContentRepo = ctx.dataSource.getRepository(EditableContent);
    formResponseRepo = ctx.dataSource.getRepository(FormResponse);

    const userRepo = ctx.dataSource.getRepository(User);
    const createUser = (email: string, admin: boolean) =>
      userRepo.save(
        userRepo.create({ email, password: "pass", name: email, admin }),
      );
    author = await createUser("author@example.com", false);
    authorToken = signAccessToken(ctx.jwtService, author);
    adminAuthor = await createUser("admin-author@example.com", true);
    adminAuthorToken = signAccessToken(ctx.jwtService, adminAuthor);
    otherToken = signAccessToken(
      ctx.jwtService,
      await createUser("other@example.com", false),
    );
  });

  afterAll(async () => {
    await actionRepo.query("DELETE FROM action");
    await closeTestApp(ctx.app);
  });

  describe("visibility", () => {
    it("opens a draft for its author by link, read-only, and leaves it out of their list", async () => {
      const action = await createAction({ name: "Draft", events: [] });

      const res = await open(authorToken, action.id).expect(200);
      expect((res.body as ActionDto).viewer?.staffPreview).toBe(true);
      expect(await listed(authorToken, action.id)).toBe(false);
    });

    it("keeps a draft hidden from members who didn't author it", async () => {
      const action = await createAction({ name: "Draft other", events: [] });

      await open(otherToken, action.id).expect(404);
    });

    it("keeps an archived action hidden from its author", async () => {
      const action = await createAction({
        name: "Archived",
        events: [pastMemberAction],
        overrides: { archived: true },
      });

      await open(authorToken, action.id).expect(404);
    });

    it("still opens for its author after launch, outside its cohort, without the preview", async () => {
      const action = await createAction({
        name: "Launched",
        events: [pastPlanned, pastMemberAction],
      });

      const res = await open(authorToken, action.id).expect(200);
      expect((res.body as ActionDto).viewer?.staffPreview).toBe(false);
      await open(otherToken, action.id).expect(404);
    });

    it("does not mark the preview for an admin author", async () => {
      const action = await createAction({
        name: "Admin draft",
        events: [],
        authors: [adminAuthor],
      });

      const res = await open(adminAuthorToken, action.id).expect(200);
      expect((res.body as ActionDto).viewer?.staffPreview).toBe(false);
    });

    it("leaves out of the preview an author who sees the task anyway", async () => {
      const action = await createAction({
        name: "Public planned",
        events: [pastPlanned, futureMemberAction],
        overrides: { visibilityMode: VisibilityMode.Public },
      });

      const res = await open(authorToken, action.id).expect(200);
      expect((res.body as ActionDto).viewer?.staffPreview).toBe(false);
      await request(server())
        .post(`/actions/dismiss/${action.id}`)
        .set("Authorization", `Bearer ${authorToken}`)
        .expect(201);
    });

    it("leaves a public-only draft's author out of the preview", async () => {
      const action = await createAction({
        name: "Public-only draft",
        events: [],
        overrides: { publicOnly: true },
      });

      const res = await open(authorToken, action.id).expect(200);
      expect((res.body as ActionDto).viewer?.staffPreview).toBe(false);
    });
  });

  describe("writes before launch", () => {
    it("refuses dismissal", async () => {
      const action = await createAction({
        name: "Dismiss",
        events: [pastPlanned, futureMemberAction],
      });

      await request(server())
        .post(`/actions/dismiss/${action.id}`)
        .set("Authorization", `Bearer ${authorToken}`)
        .expect(403, previewRefusal);
    });

    it("refuses form submission without saving the response", async () => {
      const { form, snapshot } = await createFormWithSnapshot(ctx.dataSource, {
        title: "Author form",
        schema: formSchema,
      });
      const action = await createAction({
        name: "Submit",
        events: [pastPlanned, futureMemberAction],
        overrides: { taskFormId: form.id },
      });

      await request(server())
        .post(`/tasks/submitForm/${form.id}`)
        .set("Authorization", `Bearer ${authorToken}`)
        .send({
          answers: { answer: "hi" },
          formSnapshotId: snapshot.id,
          actionId: action.id,
          deviceType: "desktop",
        })
        .expect(403, previewRefusal);
      expect(await formResponseRepo.count({ where: { formId: form.id } })).toBe(
        0,
      );
    });

    it("refuses a follow-up form without saving the response", async () => {
      const { form, snapshot } = await createFormWithSnapshot(ctx.dataSource, {
        title: "Author follow-up",
        schema: formSchema,
      });
      const action = await createAction({ name: "Follow-up", events: [] });
      await activityRepo.save(
        activityRepo.create({
          type: ActionActivityType.USER_COMPLETED,
          actionId: action.id,
          userId: author.id,
        }),
      );
      const followUp = await ctx.dataSource.getRepository(FollowUpForm).save({
        actionId: action.id,
        formId: form.id,
        startDate: new Date(Date.now() - milliseconds({ days: 1 })),
        cohortExpression: {
          type: "CompletedAction",
          actionId: action.id,
        },
      });

      await request(server())
        .post(`/tasks/submitFollowUpForm/${followUp.id}`)
        .set("Authorization", `Bearer ${authorToken}`)
        .send({
          answers: { answer: "hi" },
          formSnapshotId: snapshot.id,
          deviceType: "desktop",
        })
        .expect(403, previewRefusal);
      expect(await formResponseRepo.count({ where: { formId: form.id } })).toBe(
        0,
      );
    });

    it("refuses comments and likes", async () => {
      const action = await createAction({
        name: "Comment",
        events: [pastPlanned, futureMemberAction],
      });
      const activity = await activityRepo.save(
        activityRepo.create({
          type: ActionActivityType.USER_COMPLETED,
          actionId: action.id,
          userId: ctx.testUserId,
        }),
      );
      const comment = await commentRepo.save(
        commentRepo.create({
          parentObjectType: CommentParentObject.Action,
          parentObjectId: action.id,
          authorId: ctx.testUserId,
          editableContent: await editableContentRepo.save(
            editableContentRepo.create({ body: "existing", attachments: [] }),
          ),
        }),
      );

      await request(server())
        .post("/forum/comments")
        .set("Authorization", `Bearer ${authorToken}`)
        .send({
          editableContent: { body: "hello", attachments: [] },
          parentObjectId: action.id,
          parentObjectType: CommentParentObject.Action,
        })
        .expect(403, previewRefusal);
      await request(server())
        .post(`/actions/likeActivity/${activity.id}`)
        .set("Authorization", `Bearer ${authorToken}`)
        .expect(403, previewRefusal);
      await request(server())
        .post(`/forum/comments/${comment.id}/like`)
        .set("Authorization", `Bearer ${authorToken}`)
        .expect(403, previewRefusal);
    });

    it("accepts the author's writes once launched", async () => {
      const action = await createAction({
        name: "Launched dismiss",
        events: [pastPlanned, pastMemberAction],
      });

      await request(server())
        .post(`/actions/dismiss/${action.id}`)
        .set("Authorization", `Bearer ${authorToken}`)
        .expect(201);
    });
  });
});

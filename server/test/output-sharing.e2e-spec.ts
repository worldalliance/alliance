import type { FormSchema } from "@alliance/common/forms/form-schema";
import { milliseconds } from "date-fns";
import request from "supertest";
import {
  ActionEvent,
  ActionStatus,
} from "../src/actions/entities/action-event.entity";
import { Action } from "../src/actions/entities/action.entity";
import { TasksModule } from "../src/tasks/tasks.module";
import { closeTestApp, createTestApp, TestContext } from "./e2e-test-utils";

const schema: FormSchema = {
  pages: [
    {
      id: "p1",
      fields: [
        {
          id: "favorite",
          type: "input",
          kind: "textarea",
          label: "Favorite",
          output: { output: true },
        },
        { id: "why", type: "input", kind: "textarea", label: "Why" },
      ],
    },
  ],
  outputViews: [
    { type: "default", id: "view", blocks: [{ id: "b", fieldId: "favorite" }] },
  ],
  askSharingOnCompletion: true,
};

describe("Output sharing (e2e)", () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp([TasksModule]);
  }, 50000);

  afterAll(() => closeTestApp(ctx.app));

  it("lets only the member who answered hide and show what a response posts", async () => {
    const server = ctx.app.getHttpServer();
    const { body: form } = await request(server)
      .post("/tasks/createForm")
      .set("Authorization", `Bearer ${ctx.adminAccessToken}`)
      .send({ title: "Review", schema })
      .expect(201);
    const action = await ctx.dataSource.getRepository(Action).save({
      name: "Review",
      category: [],
      body: "",
      shortDescription: "",
      cohortExpression: { type: "Tag", tagId: ctx.defaultTag.id },
      taskFormId: form.id,
    });
    await ctx.dataSource.getRepository(ActionEvent).save({
      title: "Member phase",
      description: "",
      newStatus: ActionStatus.MemberAction,
      date: new Date(Date.now() - milliseconds({ hours: 1 })),
      action,
    });
    const { body: response } = await request(server)
      .post(`/tasks/submitForm/${form.id}`)
      .set("Authorization", `Bearer ${ctx.accessToken}`)
      .send({
        answers: { favorite: "Clean air", why: "Because" },
        publicAnswers: { favorite: true },
        formSnapshotId: form.formSnapshotId,
        actionId: action.id,
        deviceType: "desktop",
      })
      .expect(201);

    const share = (token: string, sharePublicly: unknown) =>
      request(server)
        .patch(`/tasks/myResponse/${response.id}/sharing`)
        .set("Authorization", `Bearer ${token}`)
        .send({ sharePublicly });

    const hidden = await share(ctx.accessToken, false).expect(200);
    expect(hidden.body.publicAnswers).toEqual({ favorite: false });
    await share(ctx.adminAccessToken, true).expect(404);
    await share(ctx.accessToken, "yes").expect(400);
    const saved = await request(server)
      .get(`/tasks/myResponse/${form.id}`)
      .set("Authorization", `Bearer ${ctx.accessToken}`)
      .expect(200);
    expect(saved.body.publicAnswers).toEqual({ favorite: false });
    const shown = await share(ctx.accessToken, true).expect(200);
    expect(shown.body.publicAnswers).toEqual({ favorite: true });
  });
});

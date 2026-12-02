import { ActionTaskKind } from "@alliance/common/actionTask";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import request from "supertest";
import { Action } from "../src/actions/entities/action.entity";
import { TasksModule } from "../src/tasks/tasks.module";
import { createActionAsAdmin, patchActionAsAdmin } from "./action-requests";
import { closeTestApp, createTestApp, TestContext } from "./e2e-test-utils";

const introSchema: FormSchema = {
  pages: [
    {
      id: "page-1",
      fields: [{ id: "intro", type: "display", kind: "text", text: "Welcome" }],
    },
  ],
  outputViews: [],
  aggregateViews: [],
};

const withInput: FormSchema = {
  ...introSchema,
  pages: [
    {
      id: "page-1",
      fields: [
        ...introSchema.pages[0].fields,
        { id: "note", type: "input", kind: "text", label: "Note" },
      ],
    },
  ],
};

const INPUTS_REFUSED =
  /only show information\. Remove its input fields: Note\./;

describe("Kora review action intro form (e2e)", () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp([TasksModule]);
  }, 50000);

  afterEach(async () => {
    const repo = ctx.dataSource.getRepository(Action);
    await repo.query("DELETE FROM action_form_variant");
    await repo.query("DELETE FROM action");
    await repo.query("DELETE FROM form");
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  const admin = () => ({ Authorization: `Bearer ${ctx.adminAccessToken}` });

  const createForm = async (schema: FormSchema): Promise<number> => {
    const form = await request(ctx.app.getHttpServer())
      .post("/tasks/createForm")
      .set(admin())
      .send({ title: "Intro", schema })
      .expect(201);
    return form.body.id;
  };

  const createKora = (taskFormId: number | null) =>
    createActionAsAdmin(ctx, {
      name: "kora-intro-form e2e",
      taskKind: ActionTaskKind.KoraReview,
      taskFormId,
    });

  it("creates a Kora review action with a display-only form", async () => {
    const taskFormId = await createForm(introSchema);
    const created = await createKora(taskFormId).expect(201);
    expect(created.body.taskFormId).toBe(taskFormId);
  });

  it("refuses a Kora review action whose form has input fields, naming them", async () => {
    const taskFormId = await createForm(withInput);
    const refused = await createKora(taskFormId).expect(400);
    expect(refused.body.message).toMatch(INPUTS_REFUSED);
    expect(await ctx.dataSource.getRepository(Action).count()).toBe(0);
  });

  it("refuses switching a form action with input fields to a Kora review", async () => {
    const created = await createActionAsAdmin(ctx, {
      name: "kora-intro-form e2e",
      taskFormId: await createForm(withInput),
    }).expect(201);
    const refused = await patchActionAsAdmin(ctx, created.body.id, {
      taskKind: ActionTaskKind.KoraReview,
    }).expect(400);
    expect(refused.body.message).toMatch(INPUTS_REFUSED);
    const stored = await ctx.dataSource
      .getRepository(Action)
      .findOneByOrFail({ id: created.body.id });
    expect(stored.taskKind).toBe(ActionTaskKind.Form);
  });

  it("refuses an input field added to a Kora review action's form", async () => {
    const taskFormId = await createForm(introSchema);
    await createKora(taskFormId).expect(201);
    const refused = await request(ctx.app.getHttpServer())
      .put(`/tasks/updateForm/${taskFormId}`)
      .set(admin())
      .send({ schema: withInput })
      .expect(400);
    expect(refused.body.message).toMatch(INPUTS_REFUSED);

    await request(ctx.app.getHttpServer())
      .put(`/tasks/updateForm/${taskFormId}`)
      .set(admin())
      .send({ schema: introSchema })
      .expect(200);
  });

  it("lets a form action's form take input fields", async () => {
    const taskFormId = await createForm(introSchema);
    await createActionAsAdmin(ctx, {
      name: "kora-intro-form e2e",
      taskFormId,
    }).expect(201);
    await request(ctx.app.getHttpServer())
      .put(`/tasks/updateForm/${taskFormId}`)
      .set(admin())
      .send({ schema: withInput })
      .expect(200);
  });

  it("refuses a variant of a Kora review action cloned from a form with input fields", async () => {
    const created = await createKora(await createForm(introSchema)).expect(201);
    const refused = await request(ctx.app.getHttpServer())
      .post(`/actions/${created.body.id}/form-variants`)
      .set(admin())
      .send({
        name: "B",
        splitValue: 1,
        sourceFormId: await createForm(withInput),
      })
      .expect(400);
    expect(refused.body.message).toMatch(INPUTS_REFUSED);
  });
});

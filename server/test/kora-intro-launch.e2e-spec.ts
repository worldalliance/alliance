import { emptyTaskFormSchema } from "@alliance/common/forms/empty-task-form-schema";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import {
  koraIntroQuestionsRefusal,
  koraReviewPageRefusal,
} from "@alliance/common/forms/kora-intro";
import request from "supertest";
import {
  ActionEvent,
  ActionStatus,
} from "../src/actions/entities/action-event.entity";
import { Action } from "../src/actions/entities/action.entity";
import { Form, loadedFormSnapshot } from "../src/tasks/entities/form.entity";
import { formSchemaOf } from "../src/tasks/form-snapshot-schema";
import { TasksModule } from "../src/tasks/tasks.module";
import { createActionAsAdmin, patchActionAsAdmin } from "./action-requests";
import {
  closeTestApp,
  createFormWithSnapshot,
  createTestApp,
  TestContext,
} from "./e2e-test-utils";

const NAME = "kora-intro-launch e2e";

const withFields = (fields: FormSchema["pages"][number]["fields"]) => ({
  ...emptyTaskFormSchema(),
  pages: [{ id: "page-1", fields }],
});

describe("Kora intro launch guard (e2e)", () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp([TasksModule]);
  }, 50000);

  afterEach(async () => {
    const repo = ctx.dataSource.getRepository(Action);
    await repo.query("DELETE FROM action");
    await repo.query("DELETE FROM form");
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  const launchedFormTask = async (schema: FormSchema) => {
    const { form } = await createFormWithSnapshot(ctx.dataSource, {
      title: "Intro",
      schema,
    });
    const created = await createActionAsAdmin(ctx, {
      name: NAME,
      taskFormId: form.id,
    }).expect(201);
    await ctx.dataSource.getRepository(ActionEvent).save({
      title: "Launch",
      description: "Live",
      newStatus: ActionStatus.MemberAction,
      date: new Date(),
      action: { id: created.body.id },
    });
    const id: number = created.body.id;
    return id;
  };

  it("refuses making a launched task a Kora review while its form has questions", async () => {
    const id = await launchedFormTask(
      withFields([
        { id: "age", type: "input", kind: "textarea", label: "Age" },
      ]),
    );
    const refused = await patchActionAsAdmin(ctx, id, {
      taskKind: "kora_review",
    }).expect(400);
    expect(refused.body.message).toBe(koraIntroQuestionsRefusal(NAME));
    const stored = await ctx.dataSource
      .getRepository(Action)
      .findOneByOrFail({ id });
    expect(stored.taskKind).toBe("form");
  });

  it("allows it when the form only shows content", async () => {
    const id = await launchedFormTask(
      withFields([
        { id: "h", type: "display", kind: "header", text: "Learn about KORA" },
      ]),
    );
    await patchActionAsAdmin(ctx, id, { taskKind: "kora_review" }).expect(200);
  });

  it("refuses saving a question into a launched Kora review task's form", async () => {
    const header = {
      id: "h",
      type: "display" as const,
      kind: "header" as const,
      text: "Learn about KORA",
    };
    const id = await launchedFormTask(withFields([header]));
    await patchActionAsAdmin(ctx, id, { taskKind: "kora_review" }).expect(200);
    const { taskFormId } = await ctx.dataSource
      .getRepository(Action)
      .findOneByOrFail({ id });
    if (taskFormId === null) throw new Error("the task lost its form");
    const save = (fields: FormSchema["pages"][number]["fields"]) =>
      request(ctx.app.getHttpServer())
        .put(`/tasks/updateForm/${taskFormId}`)
        .set("Authorization", `Bearer ${ctx.adminAccessToken}`)
        .send({ schema: withFields(fields) });

    const refused = await save([
      header,
      { id: "age", type: "input", kind: "textarea", label: "Age" },
    ]).expect(400);
    expect(refused.body.message).toBe(koraIntroQuestionsRefusal(NAME));
    const stored = await ctx.dataSource.getRepository(Form).findOneOrFail({
      where: { id: taskFormId },
      relations: { formSnapshot: true },
    });
    expect(
      formSchemaOf(loadedFormSnapshot(stored)).pages[0].fields.map(
        (field) => field.id,
      ),
    ).toEqual(["h"]);

    await save([{ ...header, text: "About KORA" }]).expect(200);
  });

  const reviewThenQuestion = {
    ...emptyTaskFormSchema(),
    pages: [
      { id: "review", koraReview: true as const, fields: [] },
      {
        id: "wrap-up",
        fields: [
          {
            id: "how",
            type: "input" as const,
            kind: "textarea" as const,
            label: "How did it go?",
          },
        ],
      },
    ],
  };

  it("allows questions after the Kora review page", async () => {
    const id = await launchedFormTask(reviewThenQuestion);
    await patchActionAsAdmin(ctx, id, { taskKind: "kora_review" }).expect(200);
  });

  it("refuses a launched form task whose form has a Kora review page", async () => {
    const id = await launchedFormTask(reviewThenQuestion);
    const refused = await patchActionAsAdmin(ctx, id, {
      name: "Renamed",
    }).expect(400);
    expect(refused.body.message).toBe(koraReviewPageRefusal("Renamed"));
  });
});

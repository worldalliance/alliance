import { emptyTaskFormSchema } from "@alliance/common/forms/empty-task-form-schema";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import { koraIntroQuestionsRefusal } from "@alliance/common/forms/kora-intro";
import {
  ActionEvent,
  ActionStatus,
} from "../src/actions/entities/action-event.entity";
import { Action } from "../src/actions/entities/action.entity";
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
});

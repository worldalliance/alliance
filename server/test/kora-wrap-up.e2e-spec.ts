import { ActionTaskKind } from "@alliance/common/actionTask";
import { emptyTaskFormSchema } from "@alliance/common/forms/empty-task-form-schema";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import { KoraProjectStatus } from "@alliance/common/kora";
import { Action } from "src/actions/entities/action.entity";
import { KoraBatch } from "src/kora/entities/kora-batch.entity";
import { KoraReviewer } from "src/kora/entities/kora-reviewer.entity";
import { KoraModule } from "src/kora/kora.module";
import { FormResponse } from "src/tasks/entities/formresponse.entity";
import { TasksModule } from "src/tasks/tasks.module";
import {
  closeTestApp,
  createFormWithSnapshot,
  createTestApp,
  type TestContext,
} from "./e2e-test-utils";
import { koraActionFixtures } from "./kora-action-fixtures";
import { setKoraProjectStatus } from "./kora-fixtures";

const WRAP_UP: FormSchema = {
  ...emptyTaskFormSchema(),
  pages: [
    { id: "review", koraReview: true, fields: [] },
    {
      id: "wrap-up",
      fields: [{ id: "how", type: "input", kind: "textarea", label: "How?" }],
    },
  ],
};
const THANKS_ONLY: FormSchema = {
  ...WRAP_UP,
  pages: [
    WRAP_UP.pages[0],
    {
      id: "thanks",
      fields: [{ id: "t", type: "display", kind: "text", text: "Thanks" }],
    },
  ],
};

describe("Kora review action wrap-up (e2e)", () => {
  let ctx: TestContext;
  const { liveAction, upload, uploadTwo, member, rate, eventuallyCompleted } =
    koraActionFixtures(() => ctx);

  beforeAll(async () => {
    ctx = await createTestApp([KoraModule, TasksModule]);
  }, 50000);

  beforeEach(async () => {
    await ctx.dataSource.getRepository(KoraReviewer).deleteAll();
    await ctx.dataSource.getRepository(KoraBatch).deleteAll();
    await setKoraProjectStatus(ctx, KoraProjectStatus.Active);
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  const reviewPath = (actionId: number) => `/actions/${actionId}/kora-review`;
  const actionWithForm = async (
    taskKind: ActionTaskKind,
    schema: FormSchema,
  ) => {
    const action = await liveAction(`Kora wrap-up ${taskKind}`, taskKind);
    const { form, snapshot } = await createFormWithSnapshot(ctx.dataSource, {
      title: "Wrap-up",
      schema,
    });
    await ctx.dataSource
      .getRepository(Action)
      .update(action.id, { taskFormId: form.id });
    return { action, form, snapshot };
  };
  const answers = (actionId: number, formSnapshotId: number) => ({
    answers: { how: "Clear" },
    formSnapshotId,
    actionId,
    deviceType: "desktop" as const,
  });
  const collectsExitSurvey = async (actionId: number) =>
    (await member().get(reviewPath(actionId)).expect(200)).body.assignment
      .collectExitSurvey;

  it("asks the built-in exit survey unless the action's wrap-up asks questions", async () => {
    await upload({ prefix: "A", count: 6, seconds: 360 });
    const plain = await liveAction("No form", ActionTaskKind.KoraReview);
    const thanks = await actionWithForm(ActionTaskKind.KoraReview, THANKS_ONLY);
    const asking = await actionWithForm(ActionTaskKind.KoraReview, WRAP_UP);
    expect(await collectsExitSurvey(plain.id)).toBe(true);
    expect(await collectsExitSurvey(thanks.action.id)).toBe(true);
    expect(await collectsExitSurvey(asking.action.id)).toBe(false);
  });

  it("saves the wrap-up once, only after the review completed the action", async () => {
    await uploadTwo();
    const { action, form, snapshot } = await actionWithForm(
      ActionTaskKind.KoraReview,
      WRAP_UP,
    );
    const submit = () =>
      member()
        .post(`${reviewPath(action.id)}/wrap-up`)
        .send(answers(action.id, snapshot.id));

    await submit().expect(403);
    await rate(member(), 3, reviewPath(action.id));
    expect(await eventuallyCompleted(action.id)).toBe(true);
    await submit().expect(201);
    await submit().expect(400);

    const saved = await ctx.dataSource
      .getRepository(FormResponse)
      .findBy({ formId: form.id });
    expect(saved.map((response) => response.answers)).toEqual([
      { how: "Clear" },
    ]);
  });

  it("refuses a wrap-up for an action without one", async () => {
    const formTask = await actionWithForm(ActionTaskKind.Form, WRAP_UP);
    const thanks = await actionWithForm(ActionTaskKind.KoraReview, THANKS_ONLY);
    for (const { action, snapshot } of [formTask, thanks]) {
      await member()
        .post(`${reviewPath(action.id)}/wrap-up`)
        .send(answers(action.id, snapshot.id))
        .expect(404);
    }
  });

  it("refuses completing a Kora review action by submitting its form", async () => {
    const { action, form, snapshot } = await actionWithForm(
      ActionTaskKind.KoraReview,
      WRAP_UP,
    );
    await member()
      .post(`/tasks/submitForm/${form.id}`)
      .send(answers(action.id, snapshot.id))
      .expect(400);
  });
});

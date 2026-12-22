import { ActionActivityType } from "@alliance/common/actionActivity";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import { milliseconds } from "date-fns";
import { ActionActivityService } from "src/actions/action-activity.service";
import {
  ActionEvent,
  ActionStatus,
} from "src/actions/entities/action-event.entity";
import { Action, VisibilityMode } from "src/actions/entities/action.entity";
import { ContractService } from "src/contract/contract.service";
import { TasksModule } from "src/tasks/tasks.module";
import request from "supertest";
import { closeTestApp, createTestApp, TestContext } from "./e2e-test-utils";

const schema: FormSchema = {
  pages: [
    {
      id: "p1",
      fields: [
        {
          id: "did",
          type: "input",
          kind: "textarea",
          label: "What you did",
          output: { output: true },
        },
      ],
    },
  ],
  outputViews: [
    { type: "default", id: "out", blocks: [{ id: "b1", fieldId: "did" }] },
  ],
};

describe("Action cards (e2e)", () => {
  let ctx: TestContext;
  const server = () => ctx.app.getHttpServer();
  const asAdmin = () => ({ Authorization: `Bearer ${ctx.adminAccessToken}` });
  const asMember = () => ({ Authorization: `Bearer ${ctx.accessToken}` });

  beforeAll(async () => {
    ctx = await createTestApp([TasksModule]);
    await ctx.app.get(ContractService).signContract({
      userId: ctx.testUserId,
      signedName: "Test Name",
      viaTaskForm: false,
      contractId: ctx.defaultContractId,
    });
  }, 50000);

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  const createAction = async (
    name: string,
    fields: { archived?: boolean; taskFormId?: number } = {},
  ) => {
    const action = await ctx.dataSource.getRepository(Action).save({
      name,
      category: [],
      body: "Body",
      visibilityMode: VisibilityMode.Public,
      cohortExpression: { type: "Tag", tagId: ctx.defaultTag.id },
      ...fields,
    });
    await ctx.dataSource.getRepository(ActionEvent).save({
      title: "Members act",
      description: "Member phase",
      newStatus: ActionStatus.MemberAction,
      date: new Date(Date.now() - milliseconds({ days: 30 })),
      action,
    });
    return action;
  };

  const publishUpdate = async (
    action: Action,
    title: string,
    daysAgo: number,
  ) => {
    const { body } = await request(server())
      .post(`/actions/createUpdate/${action.id}`)
      .set(asAdmin())
      .send({
        title,
        shortNotifString: "",
        date: new Date(
          Date.now() - milliseconds({ days: daysAgo }),
        ).toISOString(),
        notifyType: "none",
      })
      .expect(201);
    await request(server())
      .patch(`/actions/updateUpdate/${body.id}`)
      .set(asAdmin())
      .send({
        schema: { blocks: [{ type: "display", kind: "text", text: "Body" }] },
        expectedSchemaSnapshotId: body.schemaSnapshotId,
      })
      .expect(200);
  };

  const record = (actionId: number, type: ActionActivityType) =>
    ctx.app.get(ActionActivityService).createActionActivity({
      actionId,
      userId: ctx.testUserId,
      type,
      adminCreated: true,
    });

  it("gives the member's visible cards in the order asked, with their newest update and their response, private answers included", async () => {
    const form = await request(server())
      .post("/tasks/createForm")
      .set(asAdmin())
      .send({ title: "Clean air", schema })
      .expect(201);
    const done = await createAction("Clean air", { taskFormId: form.body.id });
    const withdrawn = await createAction("Fair pay");
    const archived = await createAction("Archived", { archived: true });
    await publishUpdate(done, "Older news", 9);
    await publishUpdate(done, "We won", 2);
    await request(server())
      .post(`/tasks/submitForm/${form.body.id}`)
      .set(asMember())
      .send({
        answers: { did: "Wrote to my mayor" },
        publicAnswers: { did: false },
        formSnapshotId: form.body.formSnapshotId,
        actionId: done.id,
        deviceType: "mobile",
      })
      .expect(201);
    await record(withdrawn.id, ActionActivityType.USER_COMPLETED);
    await record(withdrawn.id, ActionActivityType.USER_WONT_COMPLETE);

    const { body } = await request(server())
      .get(`/actionCards?ids=${withdrawn.id},${archived.id},${done.id}`)
      .set(asMember())
      .expect(200);

    expect(
      body.cards.map(
        (card: {
          name: string;
          latestUpdate: { title: string } | null;
          contribution: { answers: Record<string, unknown> } | null;
        }) => [
          card.name,
          card.latestUpdate?.title ?? null,
          card.contribution?.answers ?? null,
        ],
      ),
    ).toEqual([
      ["Fair pay", null, null],
      ["Clean air", "We won", { did: "Wrote to my mayor" }],
    ]);
  });

  it("refuses a guest", async () => {
    await request(server()).get("/actionCards?ids=1").expect(401);
  });
});

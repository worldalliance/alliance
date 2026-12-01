import { milliseconds } from "date-fns";
import {
  ActionEvent,
  ActionStatus,
} from "src/actions/entities/action-event.entity";
import { Action, VisibilityMode } from "src/actions/entities/action.entity";
import { Project } from "src/actions/entities/project.entity";
import { ContractService } from "src/contract/contract.service";
import request from "supertest";
import { closeTestApp, createTestApp, TestContext } from "./e2e-test-utils";

describe("Full list of updates (e2e)", () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await createTestApp([]);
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
    fields: { project?: Project; archived?: boolean } = {},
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

  const publishUpdate = async (action: Action, daysAgo: number) => {
    const asAdmin = { Authorization: `Bearer ${ctx.adminAccessToken}` };
    const { body } = await request(ctx.app.getHttpServer())
      .post(`/actions/createUpdate/${action.id}`)
      .set(asAdmin)
      .send({
        title: `${action.name}, ${daysAgo} days ago`,
        shortNotifString: "",
        date: new Date(
          Date.now() - milliseconds({ days: daysAgo }),
        ).toISOString(),
        notifyType: "none",
      })
      .expect(201);
    await request(ctx.app.getHttpServer())
      .patch(`/actions/updateUpdate/${body.id}`)
      .set(asAdmin)
      .send({
        schema: { blocks: [{ type: "display", kind: "text", text: "Body" }] },
        expectedSchemaSnapshotId: body.schemaSnapshotId,
      })
      .expect(200);
  };

  const memberTitles = async (path: string) => {
    const response = await request(ctx.app.getHttpServer())
      .get(path)
      .set("Authorization", `Bearer ${ctx.accessToken}`)
      .expect(200);
    return (response.body as { title: string }[]).map(({ title }) => title);
  };

  it("shows the newest visible update of each project, newest first", async () => {
    const project = await ctx.dataSource
      .getRepository(Project)
      .save({ name: "Series", slug: "series" });
    const first = await createAction("First step", { project });
    const second = await createAction("Second step", { project });
    const hidden = await createAction("Archived step", {
      project,
      archived: true,
    });
    const alone = await createAction("Alone");
    const otherAlone = await createAction("Other alone");
    await publishUpdate(alone, 2);
    await publishUpdate(alone, 9);
    await publishUpdate(first, 3);
    await publishUpdate(first, 8);
    await publishUpdate(second, 5);
    await publishUpdate(otherAlone, 4);
    await publishUpdate(hidden, 1);

    expect(await memberTitles("/actions/allUpdates")).toEqual([
      "Alone, 2 days ago",
      "First step, 3 days ago",
      "Other alone, 4 days ago",
    ]);
    expect(await memberTitles("/actions/updates")).toHaveLength(6);
  });
});

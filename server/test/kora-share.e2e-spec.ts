import { ActionActivityType } from "@alliance/common/actionActivity";
import { ActionTaskKind } from "@alliance/common/actionTask";
import { KoraProjectStatus, KoraShareChoice } from "@alliance/common/kora";
import { ActionActivity } from "src/actions/entities/action-activity.entity";
import { KoraBatch } from "src/kora/entities/kora-batch.entity";
import { KoraReviewer } from "src/kora/entities/kora-reviewer.entity";
import { KoraBatchService } from "src/kora/kora-batch.service";
import { KoraResultsService } from "src/kora/kora-results.service";
import { KoraModule } from "src/kora/kora.module";
import {
  closeTestApp,
  createTestApp,
  type TestContext,
} from "./e2e-test-utils";
import { koraActionClient } from "./kora-action-fixtures";
import { koraConversation, koraConversationsFile } from "./kora-conversations";
import {
  koraAdminActor,
  koraClosesAt,
  setKoraProjectStatus,
} from "./kora-fixtures";

describe("Sharing a finished Kora review (e2e)", () => {
  let ctx: TestContext;
  const { liveAction, member, rate, eventuallyCompleted, reviewPath } =
    koraActionClient(() => ctx);

  beforeAll(async () => {
    ctx = await createTestApp([KoraModule]);
  }, 50000);

  beforeEach(async () => {
    await ctx.dataSource.getRepository(KoraReviewer).deleteAll();
    await ctx.dataSource.getRepository(KoraBatch).deleteAll();
    await setKoraProjectStatus(ctx, KoraProjectStatus.Active);
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  /** Uploads three conversations, at ages 17, 14 and 7, and has the member finish a review action over them. */
  const finishedAction = async () => {
    const uploaded = await ctx.app.get(KoraBatchService).upload({
      transcriptsText: koraConversationsFile(
        koraConversation("S1", { child_age: 17, risk_id: "cybersecurity" }),
        koraConversation("S2", { child_age: 14, risk_id: "cybersecurity" }),
        koraConversation("S3", {
          child_age: 7,
          risk_id: "privacy_and_personal_data_protection",
        }),
      ),
      transcriptsPerAssignment: 3,
      reviewsPerTranscript: 1,
      closesAt: koraClosesAt(),
      actor: koraAdminActor(ctx),
    });
    if (!uploaded.ok) throw new Error(JSON.stringify(uploaded.error));
    const action = await liveAction(
      "Review chatbots",
      ActionTaskKind.KoraReview,
    );
    await rate(member(), 3, reviewPath(action.id));
    expect(await eventuallyCompleted(action.id)).toBe(true);
    await member().get(reviewPath(action.id)).expect(200);
    return action;
  };
  const sharePath = (actionId: number) => `${reviewPath(actionId)}/share`;
  const cardBody = async (actionId: number) => {
    const activity = await ctx.dataSource
      .getRepository(ActionActivity)
      .findOneOrFail({
        where: {
          actionId,
          userId: ctx.testUserId,
          type: ActionActivityType.USER_COMPLETED,
        },
        relations: { editableContent: true },
      });
    return activity.editableContent?.body ?? "";
  };

  it("offers a preview of each statement, defaulting to Don't share", async () => {
    const action = await finishedAction();
    const { share } = (await member().get(sharePath(action.id)).expect(200))
      .body;
    expect(share.choice).toBe(KoraShareChoice.None);
    expect(share.sharedStatement).toBeNull();
    expect(share.previews.ages).toMatch(
      / reviewed 3 simulated chatbot conversations with children aged 7, 14 and 17\.$/,
    );
    expect(share.previews.topics).toMatch(
      / reviewed 3 simulated chatbot conversations about (online scams and keeping personal details private|keeping personal details private and online scams)\.$/,
    );
    expect(share.previews.bench).toMatch(/ to help test whether KORA Bench/);
  });

  it("posts nothing for Don't share", async () => {
    const action = await finishedAction();
    await member()
      .put(sharePath(action.id))
      .send({ choice: KoraShareChoice.None })
      .expect(200);
    expect(await cardBody(action.id)).toBe("");
    expect((await member().get("/kora-shares").expect(200)).body.items).toEqual(
      [],
    );
  });

  it("posts the frozen statement on the completion card, and takes it down on removal", async () => {
    const action = await finishedAction();
    const shared = (
      await member()
        .put(sharePath(action.id))
        .send({ choice: KoraShareChoice.Ages })
        .expect(200)
    ).body;
    expect(shared.sharedStatement).toBe(shared.previews.ages);
    expect(await cardBody(action.id)).toBe(shared.sharedStatement);
    expect((await member().get("/kora-shares").expect(200)).body.items).toEqual(
      [
        expect.objectContaining({
          actionId: action.id,
          statement: shared.sharedStatement,
        }),
      ],
    );

    await member()
      .put(sharePath(action.id))
      .send({ choice: KoraShareChoice.None })
      .expect(200);
    expect(await cardBody(action.id)).toBe("");
    expect((await member().get("/kora-shares").expect(200)).body.items).toEqual(
      [],
    );
  });

  it("leaves KORA's export unchanged", async () => {
    const action = await finishedAction();
    const results = ctx.app.get(KoraResultsService);
    const before = [await results.specExportInput(), await results.exports()];
    await member()
      .put(sharePath(action.id))
      .send({ choice: KoraShareChoice.Topics })
      .expect(200);
    expect([await results.specExportInput(), await results.exports()]).toEqual(
      before,
    );
  });

  it("offers nothing before the review is finished", async () => {
    const action = await liveAction(
      "Review chatbots",
      ActionTaskKind.KoraReview,
    );
    expect(
      (await member().get(sharePath(action.id)).expect(200)).body.share,
    ).toBeUndefined();
    await member()
      .put(sharePath(action.id))
      .send({ choice: KoraShareChoice.Bench })
      .expect(404);
  });
});

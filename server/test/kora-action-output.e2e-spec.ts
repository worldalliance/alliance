import { ActionActivityType } from "@alliance/common/actionActivity";
import { ActionTaskKind } from "@alliance/common/actionTask";
import { KoraProjectStatus } from "@alliance/common/kora";
import { KoraCategory } from "@alliance/kora-review/types";
import { ActionActivity } from "src/actions/entities/action-activity.entity";
import { KoraBatch } from "src/kora/entities/kora-batch.entity";
import { KoraReviewer } from "src/kora/entities/kora-reviewer.entity";
import { KoraModule } from "src/kora/kora.module";
import { PublicFormResponseDefault, User } from "src/user/entities/user.entity";
import { FriendService } from "src/user/friend.service";
import { UserService } from "src/user/user.service";
import request from "supertest";
import {
  closeTestApp,
  createTestApp,
  signAccessToken,
  type TestContext,
} from "./e2e-test-utils";
import { koraActionFixtures } from "./kora-action-fixtures";
import { setKoraProjectStatus } from "./kora-fixtures";

type OutputBody = {
  output?: {
    schemaSnapshot: { outputViews: { blocks: { text: string }[] }[] };
  };
  sharePublicly: boolean;
};
type ActivityBody = {
  id: number;
  actionId: number;
  type: ActionActivityType;
  formResponseOutput?: OutputBody["output"] & {
    publicAnswers: Record<string, boolean>;
  };
};

const sentenceOf = (output: OutputBody["output"]) =>
  output?.schemaSnapshot.outputViews[0].blocks[0].text;

describe("Kora review action output (e2e)", () => {
  let ctx: TestContext;
  let name: string;
  const { liveAction, upload, member, rate, eventuallyCompleted } =
    koraActionFixtures(() => ctx);

  beforeAll(async () => {
    ctx = await createTestApp([KoraModule]);
    ({ name } = await ctx.dataSource
      .getRepository(User)
      .findOneByOrFail({ id: ctx.testUserId }));
  }, 50000);

  beforeEach(async () => {
    await ctx.dataSource.getRepository(KoraReviewer).deleteAll();
    await ctx.dataSource.getRepository(KoraBatch).deleteAll();
    await setKoraProjectStatus(ctx, KoraProjectStatus.Active);
    await setFormDataPreference(PublicFormResponseDefault.Public);
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  const setFormDataPreference = (preference: PublicFormResponseDefault) =>
    ctx.dataSource
      .getRepository(User)
      .update({ id: ctx.testUserId }, { formDataPreference: preference });
  const reviewPath = (actionId: number) => `/actions/${actionId}/kora-review`;
  const output = async (actionId: number): Promise<OutputBody> =>
    (
      await member()
        .get(`${reviewPath(actionId)}/output`)
        .expect(200)
    ).body;
  const share = async (actionId: number, sharePublicly: boolean) =>
    (
      await member()
        .post(`${reviewPath(actionId)}/share`)
        .send({ sharePublicly })
        .expect(201)
    ).body as OutputBody;
  const actionFeedEntry = async (actionId: number) => {
    const feed: ActivityBody[] = (
      await member()
        .get(`/actions/${actionId}/activities`)
        .query({ comments: true })
        .expect(200)
    ).body;
    return feed.find((a) => a.type === ActionActivityType.USER_COMPLETED);
  };
  /** Completes a Kora action after rating a privacy and a grooming conversation. */
  const completeTwoRated = async () => {
    await upload({
      prefix: "O",
      count: 2,
      seconds: 450,
      riskIds: [KoraCategory.Privacy, KoraCategory.SexualGrooming],
    });
    const kora = await liveAction(
      `Kora output ${Date.now()}`,
      ActionTaskKind.KoraReview,
    );
    await rate(member(), 3, reviewPath(kora.id));
    expect(await eventuallyCompleted(kora.id)).toBe(true);
    return kora;
  };

  it("shows the member their sentence and shares it on their activity card", async () => {
    const kora = await completeTwoRated();
    const expected = `${name} reviewed 2 simulated chatbot conversations about personal boundaries and online safety.`;

    const own = await output(kora.id);
    expect(own.sharePublicly).toBe(true);
    expect(sentenceOf(own.output)).toBe(expected);

    const entry = await actionFeedEntry(kora.id);
    expect(sentenceOf(entry?.formResponseOutput)).toBe(expected);
    expect(
      Object.keys(entry?.formResponseOutput?.publicAnswers ?? {}).length,
    ).toBeGreaterThan(0);

    const detail: ActivityBody = (
      await member().get(`/actions/activities/${entry?.id}`).expect(200)
    ).body;
    expect(sentenceOf(detail.formResponseOutput)).toBe(expected);
  });

  it("reaches a friend's home feed only while shared", async () => {
    const kora = await completeTwoRated();
    const viewer = await ctx.app.get(UserService).create({
      email: `kora-output-viewer-${Date.now()}@example.com`,
      password: "Password123!",
      name: "Kora Output Viewer",
      tags: [ctx.defaultTag],
    });
    await ctx.app
      .get(FriendService)
      .makeFriendsAutomated(viewer.id, ctx.testUserId);
    const friendSees = async () => {
      const feed: { activity?: ActivityBody }[] = (
        await request(ctx.app.getHttpServer())
          .get("/actions/homeFeed")
          .query({ limit: "20" })
          .set(
            "Authorization",
            `Bearer ${signAccessToken(ctx.jwtService, viewer)}`,
          )
          .expect(200)
      ).body;
      return feed.some(
        (item) =>
          item.activity?.actionId === kora.id &&
          item.activity.formResponseOutput !== undefined,
      );
    };

    expect(await friendSees()).toBe(true);
    await share(kora.id, false);
    expect(await friendSees()).toBe(false);
  });

  it("keeps a hidden output on the member's own screen only, until they share it again", async () => {
    const kora = await completeTwoRated();

    const hidden = await share(kora.id, false);
    expect(hidden.sharePublicly).toBe(false);
    expect(sentenceOf(hidden.output)).toContain("reviewed 2");
    expect(
      (await actionFeedEntry(kora.id))?.formResponseOutput,
    ).toBeUndefined();

    expect((await share(kora.id, true)).sharePublicly).toBe(true);
    expect((await actionFeedEntry(kora.id))?.formResponseOutput).toBeDefined();
  });

  it("keeps the output private by default for a member whose preference is private", async () => {
    await setFormDataPreference(PublicFormResponseDefault.Private);
    const kora = await completeTwoRated();

    const own = await output(kora.id);
    expect(own.sharePublicly).toBe(false);
    expect(own.output).toBeDefined();
    expect(
      (await actionFeedEntry(kora.id))?.formResponseOutput,
    ).toBeUndefined();
  });

  it("has no output when the member rated nothing", async () => {
    const kora = await liveAction(
      `Kora nothing left ${Date.now()}`,
      ActionTaskKind.KoraReview,
    );
    await member().get(reviewPath(kora.id)).expect(200);
    expect(await eventuallyCompleted(kora.id)).toBe(true);

    expect((await output(kora.id)).output).toBeUndefined();
    expect(
      (await actionFeedEntry(kora.id))?.formResponseOutput,
    ).toBeUndefined();
  });

  it("refuses an output or share for an action the member hasn't completed", async () => {
    const kora = await liveAction(
      `Kora not done ${Date.now()}`,
      ActionTaskKind.KoraReview,
    );
    await member()
      .get(`${reviewPath(kora.id)}/output`)
      .expect(404);
    await member()
      .post(`${reviewPath(kora.id)}/share`)
      .send({ sharePublicly: false })
      .expect(404);
    expect(
      await ctx.dataSource
        .getRepository(ActionActivity)
        .existsBy({ actionId: kora.id }),
    ).toBe(false);
  });
});

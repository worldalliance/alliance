import request from "supertest";
import type { Repository } from "typeorm";
import { Action, VisibilityMode } from "../src/actions/entities/action.entity";
import { ShareUrl } from "../src/share-urls/entities/share-url.entity";
import {
  closeTestApp,
  createTestApp,
  type TestContext,
} from "./e2e-test-utils";

describe("Share links of a task that isn't public (e2e)", () => {
  let ctx: TestContext;
  let actionRepo: Repository<Action>;
  let shareUrlRepo: Repository<ShareUrl>;
  let action: Action;

  beforeAll(async () => {
    ctx = await createTestApp([]);
    actionRepo = ctx.dataSource.getRepository(Action);
    shareUrlRepo = ctx.dataSource.getRepository(ShareUrl);
  }, 50000);

  beforeEach(async () => {
    action = await actionRepo.save(
      actionRepo.create({
        name: "Shared task",
        category: [],
        body: "body",
        visibilityMode: VisibilityMode.Public,
      }),
    );
  });

  afterAll(() => closeTestApp(ctx.app));

  const setVisibility = (changes: {
    visibilityMode: VisibilityMode;
    publicOnly?: boolean;
  }) => actionRepo.update(action.id, changes);

  const requestLink = (path: string, token: string, body: object) =>
    request(ctx.app.getHttpServer())
      .post(path)
      .set("Authorization", `Bearer ${token}`)
      .send(body);

  it.each([VisibilityMode.AllMembers, VisibilityMode.ParticipatingGroups])(
    "gets no share links when visible to %s, even one made while public",
    async (visibilityMode) => {
      const body = { actionId: action.id };
      await requestLink(
        "/share-urls/get-share-link",
        ctx.accessToken,
        body,
      ).expect(201);
      await setVisibility({ visibilityMode });

      await requestLink(
        "/share-urls/get-share-link",
        ctx.accessToken,
        body,
      ).expect(400);
      await requestLink(
        `/actions/${action.id}/referralCode`,
        ctx.accessToken,
        {},
      ).expect(400);
      await requestLink("/share-urls/create-duplicate", ctx.adminAccessToken, {
        ...body,
        userId: ctx.testUserId,
      }).expect(400);
      expect(await shareUrlRepo.countBy({ actionId: action.id })).toBe(1);
    },
  );

  it("still gets share links when its page opens to anyone with the link", async () => {
    await setVisibility({
      visibilityMode: VisibilityMode.AllMembers,
      publicOnly: true,
    });
    await requestLink("/share-urls/get-share-link", ctx.accessToken, {
      actionId: action.id,
    }).expect(201);
  });
});

import { UserVisibilityContextService } from "src/user/user-visibility-context.service";
import { closeTestApp, createTestApp, TestContext } from "./e2e-test-utils";
import { GroupJoinFixtures } from "./group-join-fixtures";

describe("The Group property a form condition reads (e2e)", () => {
  let ctx: TestContext;
  let fx: GroupJoinFixtures;
  let visibility: UserVisibilityContextService;

  beforeAll(async () => {
    ctx = await createTestApp([]);
    fx = new GroupJoinFixtures(ctx);
    visibility = ctx.app.get(UserVisibilityContextService);
  }, 50000);

  afterEach(async () => {
    await fx.cleanUp();
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  it("is set for a member of a group and unset for one in none", async () => {
    const inGroup = await fx.createUser();
    const leader = await fx.createUser();
    const awaiting = await fx.createUser();
    await fx.createGroup({ leaders: [leader], members: [inGroup] });

    const presence = async (userId: number) =>
      (await visibility.getVisibilityContext(userId)).userPropertyHasValue
        .group;

    expect(await presence(inGroup.id)).toBe(true);
    expect(await presence(awaiting.id)).toBe(false);
  });
});

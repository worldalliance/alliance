import {
  MEMBER_SEARCH_LIMIT,
  MEMBER_SEARCH_MAX_LENGTH,
} from "@alliance/common/impersonation";
import { NodeEnv } from "@alliance/common/node-env";
import { setEnv } from "@alliance/common/set-env";
import { ACCESS_COOKIE } from "src/auth/tokens";
import { User } from "src/user/entities/user.entity";
import request from "supertest";
import type { Repository } from "typeorm";
import {
  closeTestApp,
  createTestApp,
  signAccessToken,
  type TestContext,
} from "./e2e-test-utils";
import { APP_URL, impersonationFixtures } from "./impersonation-fixtures";

describe("Impersonation member picker (e2e)", () => {
  let ctx: TestContext;
  let userRepo: Repository<User>;
  const appUrl = process.env.APP_URL;
  const nodeEnv = process.env.NODE_ENV;

  const { server, createUser, asAdmin } = impersonationFixtures(() => ctx);

  beforeAll(async () => {
    process.env.APP_URL = APP_URL;
    ctx = await createTestApp([]);
    userRepo = ctx.dataSource.getRepository(User);
  }, 50000);

  afterEach(() => {
    setEnv("NODE_ENV", nodeEnv);
  });

  afterAll(async () => {
    setEnv("APP_URL", appUrl);
    await closeTestApp(ctx.app);
  });

  describe("member search", () => {
    const search = (token: string, query: string) =>
      request(server())
        .post("/auth/impersonate/members/search")
        .send({ query })
        .set("Cookie", `${ACCESS_COOKIE}=${token}`);

    const ids = (res: request.Response): number[] =>
      res.body.candidates.map(({ id }: { id: number }) => id);

    it("finds members by part of a name or by member number", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser({ name: "Admin Ana Ortiz" });
      const named = await createUser({ name: "Member Quill_Sparrow" });
      await createUser({ name: "Member Quill Sparrow" });
      const { access } = await asAdmin(admin, member);

      const byName = await search(access, "quill_spa").expect(200);
      expect(byName.body).toEqual({
        candidates: [{ id: named.id, name: named.name }],
      });

      const namesake = await createUser({ name: `0 after ${member.id}` });
      const byNumber = await search(access, String(member.id)).expect(200);
      expect(ids(byNumber)).toEqual([member.id, namesake.id]);
      const asShown = await search(access, `#${member.id}`).expect(200);
      expect(ids(asShown)).toEqual([member.id]);

      await search(access, "2147483648").expect(200);

      const literal = await search(access, "%").expect(200);
      expect(ids(literal)).toEqual([]);

      const blank = await search(access, " ").expect(200);
      expect(ids(blank)).toEqual([]);
    });

    it("lists a member whose whole name it is before more than a page of partial matches", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const { access } = await asAdmin(admin, member);
      const last = await createUser({ name: "Zz Zephrine" });
      for (let i = 0; i < MEMBER_SEARCH_LIMIT; i++)
        await createUser({ name: "Aa Zephrine" });
      const exact = await createUser({ name: "Zephrine" });

      const found = ids(await search(access, "zephrine").expect(200));
      expect(found).toHaveLength(MEMBER_SEARCH_LIMIT);
      expect(found[0]).toBe(exact.id);
      expect(found).not.toContain(last.id);
      const namesakes = found.slice(1);
      expect(namesakes).toEqual([...namesakes].sort((a, b) => a - b));
    });

    it.each([
      ["longer than the limit", "a".repeat(MEMBER_SEARCH_MAX_LENGTH + 1)],
      ["holding a NUL, which Postgres can't store", "a\0"],
      ["holding half a surrogate pair, which Postgres can't store", "a\ud800"],
    ])("refuses a query %s", async (_, query) => {
      const admin = await createUser({ admin: true });
      const { access } = await asAdmin(admin, await createUser());
      await search(access, query).expect(400);
    });

    it("hides review accounts in production", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const reviewer = await createUser({
        name: "Reviewer Wren Halloway",
        isTestUser: true,
      });
      const { access } = await asAdmin(admin, member);

      const queries = ["Wren Hallo", `#${reviewer.id}`];
      for (const query of queries) {
        const found = ids(await search(access, query).expect(200));
        expect(found).toEqual([reviewer.id]);
      }
      setEnv("NODE_ENV", NodeEnv.Production);
      for (const query of queries) {
        expect(ids(await search(access, query).expect(200))).toEqual([]);
      }
    });

    it("refuses once the member's sessions are revoked", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const { access } = await asAdmin(admin, member);
      await userRepo.increment({ id: member.id }, "sessionGeneration", 1);

      await search(access, "a").expect(401);
    });

    it("refuses once the admin is no longer an admin", async () => {
      const admin = await createUser({ admin: true });
      const { access } = await asAdmin(admin, await createUser());
      await userRepo.update(admin.id, { admin: false });

      await search(access, "a").expect(403);
    });

    it("refuses a session that isn't impersonating", async () => {
      const admin = await createUser({ admin: true });
      await search(signAccessToken(ctx.jwtService, admin), "a").expect(403);
    });
  });
});

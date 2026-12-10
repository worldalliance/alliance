import {
  MEMBER_SEARCH_LIMIT,
  MEMBER_SEARCH_MAX_LENGTH,
} from "@alliance/common/impersonation";
import { NodeEnv } from "@alliance/common/node-env";
import { setEnv } from "@alliance/common/set-env";
import { AuthService } from "src/auth/auth.service";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "src/auth/tokens";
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

  const { server, createUser, cookie, claims, asAdmin } = impersonationFixtures(
    () => ctx,
  );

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

  describe("switch", () => {
    const switchTo = (params: { refresh: string; from: User; to: User }) =>
      request(server())
        .post(`/auth/impersonate/switch/${params.to.id}`)
        .send({ viewedId: params.from.id })
        .set("Origin", APP_URL)
        .set("Cookie", `${REFRESH_COOKIE}=${params.refresh}`);

    it("moves to another member as the same admin", async () => {
      const admin = await createUser({ admin: true, sessionGeneration: 3 });
      const member = await createUser();
      const next = await createUser();
      const { refresh } = await asAdmin(admin, member);

      const res = await switchTo({ refresh, from: member, to: next }).expect(
        200,
      );
      for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
        expect(claims(cookie(res, name))).toMatchObject({
          sub: next.id,
          isImpersonation: true,
          impersonator: { id: admin.id, sessionGeneration: 3 },
        });
      }
    });

    it.each([
      [
        "switched to another member",
        async (admin: User) =>
          (await asAdmin(admin, await createUser())).refresh,
      ],
      [
        "gone back to admin",
        async (admin: User) =>
          (await ctx.app.get(AuthService).sessionTokens(admin)).refresh_token,
      ],
    ])(
      "refuses a page once another tab has %s, leaving that session as it is",
      async (_, changedBy) => {
        const refresh = await changedBy(await createUser({ admin: true }));
        const [from, to] = [await createUser(), await createUser()];
        const res = await switchTo({ refresh, from, to }).expect(409);
        expect(res.headers["set-cookie"]).toBeUndefined();
      },
    );

    it("refuses once the admin is no longer an admin", async () => {
      const admin = await createUser({ admin: true });
      const [from, to] = [await createUser(), await createUser()];
      const { refresh } = await asAdmin(admin, from);
      await userRepo.update(admin.id, { admin: false });

      await switchTo({ refresh, from, to }).expect(403);
    });

    it("refuses once the member's sessions are revoked", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const next = await createUser();
      const { refresh } = await asAdmin(admin, member);
      await userRepo.increment({ id: member.id }, "sessionGeneration", 1);

      await switchTo({ refresh, from: member, to: next }).expect(401);
    });

    it("refuses a review account in production", async () => {
      const admin = await createUser({ admin: true });
      const reviewer = await createUser({ isTestUser: true });
      const from = await createUser();
      const { refresh } = await asAdmin(admin, from);
      setEnv("NODE_ENV", NodeEnv.Production);

      const res = await switchTo({ refresh, from, to: reviewer }).expect(403);
      expect(res.body.message).toMatch(/^Review accounts/);
    });

    it("refuses an access token, which the new refresh token would outlive", async () => {
      const admin = await createUser({ admin: true });
      const next = await createUser();
      const member = await createUser();
      const { access } = await asAdmin(admin, member);
      await request(server())
        .post(`/auth/impersonate/switch/${next.id}`)
        .send({ viewedId: member.id })
        .set("Origin", APP_URL)
        .set("Authorization", `Bearer ${access}`)
        .expect(401);
    });

    it("refuses a page on another origin", async () => {
      const admin = await createUser({ admin: true });
      const [from, to] = [await createUser(), await createUser()];
      const { refresh } = await asAdmin(admin, from);
      await switchTo({ refresh, from, to })
        .set("Origin", "https://thurs.alliance.test")
        .expect(403);
    });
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

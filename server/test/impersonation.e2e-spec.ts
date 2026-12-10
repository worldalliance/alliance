import { NodeEnv } from "@alliance/common/node-env";
import { setEnv } from "@alliance/common/set-env";
import { JwtService } from "@nestjs/jwt";
import { AuthService } from "src/auth/auth.service";
import { TokenMode } from "src/auth/dto/signin.dto";
import { SessionService } from "src/auth/session.service";
import {
  ACCESS_COOKIE,
  type JwtPayload,
  REFRESH_COOKIE,
} from "src/auth/tokens";
import { User } from "src/user/entities/user.entity";
import request from "supertest";
import type { Repository } from "typeorm";
import {
  closeTestApp,
  createTestApp,
  sessionCookies,
  signAccessToken,
  signImpersonationToken,
  type TestContext,
} from "./e2e-test-utils";

const APP_URL = "https://app.example.org";

describe("Impersonation (e2e)", () => {
  let ctx: TestContext;
  let userRepo: Repository<User>;
  let emails = 0;
  const appUrl = process.env.APP_URL;
  const nodeEnv = process.env.NODE_ENV;

  const server = () => ctx.app.getHttpServer();

  const createUser = (overrides: Partial<User> = {}): Promise<User> =>
    userRepo.save(
      userRepo.create({
        name: "Member Lulu Fernwhistle",
        email: `impersonation-${emails++}@example.com`,
        password: "pass",
        ...overrides,
      }),
    );

  const cookie = (res: request.Response, name: string): string | undefined => {
    const header = res.headers["set-cookie"];
    const cookies: string[] = Array.isArray(header) ? header : [];
    return cookies
      .find((c) => c.startsWith(`${name}=`))
      ?.split(";")[0]
      .slice(name.length + 1);
  };

  const claims = (token: string | undefined): JwtPayload => {
    expect(token).toBeTruthy();
    return ctx.jwtService.decode(token ?? "");
  };

  const start = async (refreshToken: string, member: User) => {
    const res = await request(server())
      .get(`/auth/impersonate/${member.id}`)
      .set("Cookie", `${REFRESH_COOKIE}=${refreshToken}`)
      .expect(302);
    return {
      access: cookie(res, ACCESS_COOKIE) ?? "",
      refresh: cookie(res, REFRESH_COOKIE) ?? "",
    };
  };

  const asAdmin = async (admin: User, member: User) => {
    const own = await ctx.app.get(AuthService).sessionTokens(admin);
    return start(own.refresh_token, member);
  };

  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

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

  it("refuses a member who isn't an admin", async () => {
    const member = await createUser();
    await request(server())
      .get(`/auth/impersonate/${member.id}`)
      .set("Cookie", await sessionCookies(ctx.app, ctx.testUserId))
      .expect(401);
  });

  it("signs an admin in as the member, through refresh, and opens their tasks", async () => {
    const member = await createUser();
    const browser = request.agent(server());
    await browser
      .post("/auth/admin/login")
      .send({ email: "admin@example.com", password: "pass", mode: "cookie" })
      .expect(200);
    const started = await browser
      .get(`/auth/impersonate/${member.id}`)
      .expect(302);
    expect(started.headers.location).toBe(`${APP_URL}/tasks`);

    const viewing = { user: { id: member.id }, isImpersonation: true };
    const landed = await browser.get("/auth/me").expect(200);
    expect(landed.body).toMatchObject(viewing);

    const returning = request.agent(server());
    await returning
      .post("/auth/refresh")
      .set("Cookie", `${REFRESH_COOKIE}=${cookie(started, REFRESH_COOKIE)}`)
      .expect(200);
    const refreshed = await returning.get("/auth/me").expect(200);
    expect(refreshed.body).toMatchObject(viewing);
  });

  it("takes the refresh token alone, and not the access token, which the session it starts would outlive", async () => {
    const member = await createUser();
    const [access, refresh] = await sessionCookies(ctx.app, ctx.adminUserId);
    const startWith = (token: string) =>
      request(server())
        .get(`/auth/impersonate/${member.id}`)
        .set("Cookie", token);
    await startWith(refresh).expect(302);
    await startWith(access).expect(401);
    await request(server())
      .get(`/auth/impersonate/${member.id}`)
      .set("Authorization", `Bearer ${ctx.adminAccessToken}`)
      .expect(401);
  });

  it("refuses an admin's access token with another account's refresh token", async () => {
    const member = await createUser();
    const [access] = await sessionCookies(ctx.app, ctx.adminUserId);
    const [, refresh] = await sessionCookies(ctx.app, ctx.testUserId);
    const res = await request(server())
      .get(`/auth/impersonate/${member.id}`)
      .set("Cookie", [access, refresh])
      .expect(401);
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("answers 400 for a member number past the id range", async () => {
    await request(server())
      .get("/auth/impersonate/2147483648")
      .set("Cookie", await sessionCookies(ctx.app, ctx.adminUserId))
      .expect(400);
  });

  it("records the admin who started it, through refresh", async () => {
    const admin = await createUser({ admin: true, sessionGeneration: 3 });
    const member = await createUser();

    const { access, refresh } = await asAdmin(admin, member);
    const recorded = {
      sub: member.id,
      isImpersonation: true,
      impersonator: { id: admin.id, sessionGeneration: 3 },
    };
    expect(claims(access)).toMatchObject(recorded);

    await userRepo.increment({ id: admin.id }, "sessionGeneration", 1);
    const refreshed = await request(server())
      .post("/auth/refresh")
      .set("Cookie", `${REFRESH_COOKIE}=${refresh}`)
      .expect(200);
    for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
      expect(claims(cookie(refreshed, name))).toMatchObject(recorded);
    }
  });

  it("keeps the original admin when an impersonated admin impersonates again", async () => {
    const admin = await createUser({ admin: true, sessionGeneration: 3 });
    const otherAdmin = await createUser({ admin: true, sessionGeneration: 5 });
    const member = await createUser();
    const { refresh } = await asAdmin(admin, otherAdmin);

    const again = await start(refresh, member);
    expect(claims(again.access)).toMatchObject({
      sub: member.id,
      impersonator: { id: admin.id, sessionGeneration: 3 },
    });
  });

  // Recording the impersonated admin would hand their session to whoever was
  // impersonating them.
  it("records nobody when an impersonated admin impersonates again in a session begun before the admin was recorded", async () => {
    const otherAdmin = await createUser({ admin: true });
    const member = await createUser();
    const legacy = await ctx.app
      .get(AuthService)
      .sessionTokens(otherAdmin, { impersonator: undefined });
    const started = claims((await start(legacy.refresh_token, member)).access);
    expect(started).toMatchObject({ sub: member.id, isImpersonation: true });
    expect(started.impersonator).toBeUndefined();
  });

  // Losing the mark on refresh would make it an ordinary member session.
  it("stays an impersonation through refresh when begun before the admin was recorded", async () => {
    const member = await createUser();
    const legacy = ctx.jwtService.sign(
      {
        sub: member.id,
        email: member.email,
        sessionGeneration: 0,
        tokenType: "refresh",
        isImpersonation: true,
      },
      { secret: process.env.JWT_REFRESH_SECRET },
    );

    const { body } = await request(server())
      .post(`/auth/refresh?mode=${TokenMode.Header}`)
      .set(bearer(legacy))
      .expect(200);
    for (const token of [body.access_token, body.refresh_token]) {
      expect(claims(token).isImpersonation).toBe(true);
      expect(claims(token).impersonator).toBeUndefined();
    }
  });

  describe("the admin behind a session", () => {
    const currentImpersonator = (token: string) =>
      ctx.app.get(SessionService).currentImpersonator(claims(token));

    it("is the one who started it", async () => {
      const admin = await createUser({ admin: true, sessionGeneration: 3 });
      const member = await createUser();
      const { access } = await asAdmin(admin, member);
      expect((await currentImpersonator(access))?.id).toBe(admin.id);
    });

    it.each([
      ["is no longer an admin", { admin: false }],
      ["has had their sessions revoked", { sessionGeneration: 1 }],
      ["was deleted", { deletedAt: new Date() }],
    ])("is nobody once that admin %s", async (_, change) => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const { access } = await asAdmin(admin, member);
      await userRepo.update(admin.id, change);
      expect(await currentImpersonator(access)).toBeNull();
    });

    it("is the same in production, unless that admin is a review account", async () => {
      const admin = await createUser({ admin: true });
      const { access } = await asAdmin(admin, await createUser());
      setEnv("NODE_ENV", NodeEnv.Production);
      expect((await currentImpersonator(access))?.id).toBe(admin.id);
      await userRepo.update(admin.id, { isTestUser: true });
      expect(await currentImpersonator(access)).toBeNull();
    });

    it("is nobody for a session begun before the admin was recorded", async () => {
      const member = await createUser();
      const legacy = signImpersonationToken(ctx.jwtService, member);
      expect(await currentImpersonator(legacy)).toBeNull();
    });

    it("is nobody for a session that isn't impersonating", async () => {
      const admin = await createUser({ admin: true });
      const own = signAccessToken(ctx.jwtService, admin);
      expect(await currentImpersonator(own)).toBeNull();
    });
  });

  describe("stop", () => {
    const stop = (refresh: string, viewed: User) =>
      request(server())
        .post("/auth/impersonate/stop")
        .send({ viewedId: viewed.id })
        .set("Origin", APP_URL)
        .set("Cookie", `${REFRESH_COOKIE}=${refresh}`);

    it("signs the admin back in as themselves", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const { refresh } = await asAdmin(admin, member);

      const res = await stop(refresh, member).expect(200);
      expect(res.body).toEqual({ restored: true });

      const [access, renewal] = [ACCESS_COOKIE, REFRESH_COOKIE].map(
        (name) => `${name}=${cookie(res, name)}`,
      );
      const refreshed = await request(server())
        .post("/auth/refresh")
        .set("Cookie", renewal)
        .expect(200);
      for (const signedIn of [
        access,
        `${ACCESS_COOKIE}=${cookie(refreshed, ACCESS_COOKIE)}`,
      ]) {
        const me = await request(server())
          .get("/auth/me")
          .set("Cookie", signedIn)
          .expect(200);
        expect(me.body.user.id).toBe(admin.id);
        expect(me.body.isImpersonation).toBeUndefined();
      }
    });

    it("signs the admin back in after the member they viewed was deleted", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const { refresh } = await asAdmin(admin, member);
      await userRepo.update(member.id, {
        deletedAt: new Date(),
        sessionGeneration: 1,
      });

      const res = await stop(refresh, member).expect(200);
      expect(res.body).toEqual({ restored: true });
      expect(claims(cookie(res, ACCESS_COOKIE)).sub).toBe(admin.id);
    });

    it("signs out when the admin is no longer a current admin", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const { refresh } = await asAdmin(admin, member);
      await userRepo.update(admin.id, { admin: false });

      const res = await stop(refresh, member).expect(200);
      expect(res.body).toEqual({ restored: false });
      expect(cookie(res, ACCESS_COOKIE)).toBe("");
      expect(cookie(res, REFRESH_COOKIE)).toBe("");
    });

    it("signs out of a session begun before the admin was recorded", async () => {
      const member = await createUser();
      const legacy = await ctx.app
        .get(AuthService)
        .sessionTokens(member, { impersonator: undefined });
      const res = await stop(legacy.refresh_token, member).expect(200);
      expect(res.body).toEqual({ restored: false });
      expect(cookie(res, ACCESS_COOKIE)).toBe("");
      expect(cookie(res, REFRESH_COOKIE)).toBe("");
    });

    it("refuses a page whose session another tab has changed, leaving that one as it is", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const other = await asAdmin(admin, await createUser());
      const { refresh_token: own } = await ctx.app
        .get(AuthService)
        .sessionTokens(member);
      for (const held of [other.refresh, own]) {
        const res = await stop(held, member).expect(409);
        expect(res.headers["set-cookie"]).toBeUndefined();
      }
    });

    it("signs out on an access token alone, which the admin's new session would outlive", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const { access } = await asAdmin(admin, member);
      const res = await request(server())
        .post("/auth/impersonate/stop")
        .send({ viewedId: member.id })
        .set("Origin", APP_URL)
        .set("Cookie", `${ACCESS_COOKIE}=${access}`)
        .expect(200);
      expect(res.body).toEqual({ restored: false });
      expect(cookie(res, ACCESS_COOKIE)).toBe("");
    });

    it("signs out on an expired refresh token, or an access token in its place", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const { access, refresh } = await asAdmin(admin, member);
      const expired = new JwtService().sign(
        { ...claims(refresh), exp: 1 },
        { secret: process.env.JWT_REFRESH_SECRET },
      );
      for (const token of [expired, access]) {
        const res = await stop(token, member).expect(200);
        expect(res.body).toEqual({ restored: false });
        expect(cookie(res, ACCESS_COOKIE)).toBe("");
        expect(cookie(res, REFRESH_COOKIE)).toBe("");
      }
    });

    it("refuses a page on another origin", async () => {
      const admin = await createUser({ admin: true });
      const member = await createUser();
      const { refresh } = await asAdmin(admin, member);
      await stop(refresh, member)
        .set("Origin", "https://thurs.alliance.test")
        .expect(403);
    });
  });
});

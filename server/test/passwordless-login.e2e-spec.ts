import { Deployment } from "@alliance/common/deployed-config";
import { setEnv } from "@alliance/common/set-env";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "src/auth/tokens";
import { User } from "src/user/entities/user.entity";
import request from "supertest";
import {
  closeTestApp,
  createTestApp,
  type TestContext,
} from "./e2e-test-utils";
import { APP_URL, impersonationFixtures } from "./impersonation-fixtures";

describe("Passwordless login (e2e)", () => {
  let ctx: TestContext;
  let admin: User;
  let member: User;
  const appUrl = process.env.APP_URL;
  const deployment = process.env.DEPLOYMENT;

  const { server, createUser, cookie, claims } = impersonationFixtures(
    () => ctx,
  );

  const post = (path: string, body: object = {}, origin = APP_URL) =>
    request(server())
      .post(`/auth/passwordless/${path}`)
      .set("Origin", origin)
      .send(body);

  beforeAll(async () => {
    process.env.APP_URL = APP_URL;
    ctx = await createTestApp([]);
    const users = ctx.dataSource.getRepository(User);
    await users.update({ admin: true }, { admin: false });
    member = await createUser({ name: "Member Zephrine Quillfeather" });
    admin = await createUser({ admin: true, sessionGeneration: 3 });
    await createUser({ admin: true });
  }, 50000);

  beforeEach(() => setEnv("DEPLOYMENT", Deployment.Thursday));

  afterAll(async () => {
    setEnv("APP_URL", appUrl);
    setEnv("DEPLOYMENT", deployment);
    await closeTestApp(ctx.app);
  });

  const paths = () => ["admin", `members/${member.id}`, "members/search"];

  it.each([undefined, Deployment.Staging, Deployment.Production])(
    "doesn't exist when the deployment is %s",
    async (name) => {
      setEnv("DEPLOYMENT", name);
      for (const path of paths()) {
        const res = await post(path, { query: "zeph" }).expect(404);
        expect(res.headers["set-cookie"]).toBeUndefined();
      }
    },
  );

  it("refuses another site's page", async () => {
    for (const path of paths()) {
      await post(path, { query: "zeph" }, "https://elsewhere.test").expect(403);
    }
  });

  it("logs in as the first admin, not impersonating", async () => {
    const res = await post("admin").expect(200);
    for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
      const session = claims(cookie(res, name));
      expect(session).toMatchObject({ sub: admin.id, sessionGeneration: 3 });
      expect(session.isImpersonation).toBeFalsy();
    }
  });

  it("logs in as a member with that admin to go back to", async () => {
    const res = await post(`members/${member.id}`).expect(200);
    expect(claims(cookie(res, REFRESH_COOKIE))).toMatchObject({
      sub: member.id,
      isImpersonation: true,
      impersonator: { id: admin.id, sessionGeneration: 3 },
    });

    const back = await request(server())
      .post("/auth/impersonate/stop")
      .set("Origin", APP_URL)
      .set("Cookie", `${REFRESH_COOKIE}=${cookie(res, REFRESH_COOKIE)}`)
      .send({ viewedId: member.id })
      .expect(200);
    expect(back.body).toEqual({ restored: true });
    expect(claims(cookie(back, REFRESH_COOKIE)).sub).toBe(admin.id);
  });

  it("refuses a member who doesn't exist", async () => {
    await post("members/2147483647").expect(400);
  });

  it("finds members by name", async () => {
    const res = await post("members/search", { query: "zephrine" }).expect(200);
    expect(res.body).toEqual({
      candidates: [{ id: member.id, name: member.name }],
    });
  });
});

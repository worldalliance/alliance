import { setEnv } from "@alliance/common/set-env";
import { REFRESH_COOKIE } from "src/auth/tokens";
import { User } from "src/user/entities/user.entity";
import request from "supertest";
import type { Repository } from "typeorm";
import {
  closeTestApp,
  createTestApp,
  type TestContext,
} from "./e2e-test-utils";

const APP_URL = "https://app.example.org";

describe("Impersonation (e2e)", () => {
  let ctx: TestContext;
  let userRepo: Repository<User>;
  let emails = 0;
  const appUrl = process.env.APP_URL;

  const server = () => ctx.app.getHttpServer();

  const createUser = (): Promise<User> =>
    userRepo.save(
      userRepo.create({
        name: "Member Lulu Fernwhistle",
        email: `impersonation-${emails++}@example.com`,
        password: "pass",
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

  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    process.env.APP_URL = APP_URL;
    ctx = await createTestApp([]);
    userRepo = ctx.dataSource.getRepository(User);
  }, 50000);

  afterAll(async () => {
    setEnv("APP_URL", appUrl);
    await closeTestApp(ctx.app);
  });

  it("refuses a member who isn't an admin", async () => {
    const member = await createUser();
    await request(server())
      .get(`/auth/impersonate/${member.id}`)
      .set(bearer(ctx.accessToken))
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

  it("answers 400 for a member number past the id range", async () => {
    await request(server())
      .get("/auth/impersonate/2147483648")
      .set(bearer(ctx.adminAccessToken))
      .expect(400);
  });
});

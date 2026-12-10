import { AuthService } from "src/auth/auth.service";
import {
  ACCESS_COOKIE,
  type JwtPayload,
  REFRESH_COOKIE,
} from "src/auth/tokens";
import { User } from "src/user/entities/user.entity";
import request from "supertest";
import type { TestContext } from "./e2e-test-utils";

export const APP_URL = "https://app.example.org";

export const impersonationFixtures = (ctx: () => TestContext) => {
  let emails = 0;

  const server = () => ctx().app.getHttpServer();

  const createUser = (overrides: Partial<User> = {}): Promise<User> => {
    const users = ctx().dataSource.getRepository(User);
    return users.save(
      users.create({
        name: "Member Lulu Fernwhistle",
        email: `impersonation-${emails++}@example.com`,
        password: "pass",
        ...overrides,
      }),
    );
  };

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
    return ctx().jwtService.decode(token ?? "");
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
    const own = await ctx().app.get(AuthService).sessionTokens(admin);
    return start(own.refresh_token, member);
  };

  return { server, createUser, cookie, claims, start, asAdmin };
};

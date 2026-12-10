import { ForbiddenException } from "@nestjs/common";
import { ExecutionContextHost } from "@nestjs/core/helpers/execution-context-host";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { User } from "src/user/entities/user.entity";
import type { Repository } from "typeorm";
import { SessionService } from "../session.service";
import { type JwtPayload, JWTTokenType } from "../tokens";
import { ImpersonatorGuard } from "./impersonator.guard";

const session: JwtPayload = {
  sub: 7,
  email: "member@example.com",
  tokenType: JWTTokenType.access,
  isImpersonation: true,
  impersonator: { id: 3, sessionGeneration: 0 },
};

const canActivate = async (admin: User | null) => {
  const module = await Test.createTestingModule({
    providers: [
      ImpersonatorGuard,
      SessionService,
      {
        provide: getRepositoryToken(User),
        useValue: {
          findOne: ({ where }) =>
            Promise.resolve(
              !Array.isArray(where) && where?.id === session.impersonator?.id
                ? admin
                : null,
            ),
        } satisfies Pick<Repository<User>, "findOne">,
      },
    ],
  }).compile();
  return module
    .get(ImpersonatorGuard)
    .canActivate(new ExecutionContextHost([{ user: session }]));
};

describe("ImpersonatorGuard", () => {
  it("admits a session with a current admin behind it", async () => {
    expect(await canActivate(new User())).toBe(true);
  });

  it("refuses a session with no current admin behind it", async () => {
    await expect(canActivate(null)).rejects.toBeInstanceOf(ForbiddenException);
  });
});

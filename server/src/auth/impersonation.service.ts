import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { UserService } from "src/user/user.service";
import { AuthService } from "./auth.service";
import { isRefusedReviewAccount } from "./review-account";
import {
  generationOf,
  impersonationOf,
  type JwtPayload,
  type SessionTokens,
} from "./tokens";

// Postgres fails a query for an id past its int range rather than matching
// nothing.
const isPossibleMemberId = (id: number): boolean =>
  id > 0 && id <= 2_147_483_647;

@Injectable()
export class ImpersonationService {
  constructor(
    private authService: AuthService,
    private usersService: UserService,
  ) {}

  async start(params: {
    memberId: number;
    session: JwtPayload;
  }): Promise<SessionTokens> {
    const { memberId, session } = params;
    const user = isPossibleMemberId(memberId)
      ? await this.usersService.findOne(memberId)
      : null;
    if (!user) {
      throw new BadRequestException("User not found");
    }
    if (isRefusedReviewAccount(user)) {
      throw new ForbiddenException(
        "Review accounts can't be impersonated in production",
      );
    }
    return this.authService.sessionTokens(
      user,
      impersonationOf(session) ?? {
        impersonator: {
          id: session.sub,
          sessionGeneration: generationOf(session),
        },
      },
    );
  }
}

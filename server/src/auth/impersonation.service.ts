import { R } from "@alliance/common/result";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { UserService } from "src/user/user.service";
import { AuthService } from "./auth.service";
import { isRefusedReviewAccount } from "./review-account";
import { SessionService } from "./session.service";
import {
  generationOf,
  impersonationOf,
  type JwtPayload,
  type SessionTokens,
  verifyRefreshToken,
} from "./tokens";

// Postgres fails a query for an id past its int range rather than matching
// nothing.
const isPossibleMemberId = (id: number): boolean =>
  id > 0 && id <= 2_147_483_647;

/** Tabs share the session, so a page can ask to change one that another tab has
 * since put in its place. */
function assertViewing(session: JwtPayload, viewedId: number): void {
  if (!session.isImpersonation || session.sub !== viewedId) {
    throw new ConflictException("Another tab has changed the session");
  }
}

@Injectable()
export class ImpersonationService {
  constructor(
    private authService: AuthService,
    private usersService: UserService,
    private sessionService: SessionService,
    private jwtService: JwtService,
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

  /** The admin's own session, or null when there is no current admin to give
   * one to. Doesn't ask for the viewed member to be current: deleting them
   * leaves the admin entitled to their own session. */
  async stop(params: {
    refreshToken: string | undefined;
    viewedId: number;
  }): Promise<SessionTokens | null> {
    const session = await R.fromPromise(
      verifyRefreshToken(this.jwtService, params.refreshToken ?? ""),
    );
    if (!session.ok) return null;
    assertViewing(session.value, params.viewedId);
    const admin = await this.sessionService.currentImpersonator(session.value);
    return admin && this.authService.sessionTokens(admin);
  }
}

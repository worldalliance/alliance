import { MEMBER_SEARCH_LIMIT } from "@alliance/common/impersonation";
import { R } from "@alliance/common/result";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "src/user/entities/user.entity";
import { UserService } from "src/user/user.service";
import { escapeLike } from "src/utils/escape-like";
import type { Repository } from "src/utils/Repository";
import { Brackets } from "typeorm";
import { AuthService } from "./auth.service";
import type { ImpersonationCandidate } from "./dto/impersonation.dto";
import {
  isRefusedReviewAccount,
  refusesReviewAccounts,
} from "./review-account";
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

/** The member number `query` names, as the app shows it (`#123`) or bare. */
function memberNumberOf(query: string): number | undefined {
  const digits = /^#?\s*(\d{1,10})$/.exec(query)?.[1];
  const id = digits === undefined ? undefined : Number(digits);
  return id !== undefined && isPossibleMemberId(id) ? id : undefined;
}

@Injectable()
export class ImpersonationService {
  constructor(
    private authService: AuthService,
    private usersService: UserService,
    private sessionService: SessionService,
    private jwtService: JwtService,
    @InjectRepository(User)
    private userRepository: Repository<User>,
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

  async switchTo(params: {
    memberId: number;
    session: JwtPayload;
    viewedId: number;
  }): Promise<SessionTokens> {
    const { memberId, session, viewedId } = params;
    // Before the admin is checked: the session that another tab went back to
    // has no impersonator, and refusing it would hide that it changed.
    assertViewing(session, viewedId);
    await this.sessionService.assertImpersonator(session);
    return this.start({ memberId, session });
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

  /** Members whose name contains `query`, after any whose whole name it is
   * and, first of all, the one its member number names. */
  async candidates(query: string): Promise<ImpersonationCandidate[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];
    const id = memberNumberOf(trimmed);
    const name = escapeLike(trimmed);
    const search = this.userRepository
      .createQueryBuilder("user")
      .select(["user.id", "user.name"])
      .where(
        new Brackets((match) => {
          match.where("user.name ILIKE :contains", { contains: `%${name}%` });
          if (id !== undefined) {
            match.orWhere("user.id = :id", { id });
          }
        }),
      );
    if (refusesReviewAccounts()) {
      search.andWhere("user.isTestUser = false");
    }
    if (id !== undefined) {
      search.orderBy("user.id = :id", "DESC");
    }
    return search
      .addOrderBy("user.name ILIKE :name", "DESC")
      .setParameter("name", name)
      .addOrderBy("user.name")
      .addOrderBy("user.id")
      .take(MEMBER_SEARCH_LIMIT)
      .getMany();
  }
}

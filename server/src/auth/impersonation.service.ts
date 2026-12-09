import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { UserService } from "src/user/user.service";
import { AuthService } from "./auth.service";
import { isRefusedReviewAccount } from "./review-account";
import type { SessionTokens } from "./tokens";

@Injectable()
export class ImpersonationService {
  constructor(
    private authService: AuthService,
    private usersService: UserService,
  ) {}

  async start(memberId: number): Promise<SessionTokens> {
    const user = await this.usersService.findOne(memberId);
    if (!user) {
      throw new BadRequestException("User not found");
    }
    if (isRefusedReviewAccount(user)) {
      throw new ForbiddenException(
        "Review accounts can't be impersonated in production",
      );
    }
    return this.authService.sessionTokens(user, { isImpersonation: true });
  }
}

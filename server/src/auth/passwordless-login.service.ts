import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "src/user/entities/user.entity";
import type { Repository } from "src/utils/Repository";
import { AuthService } from "./auth.service";
import { ImpersonationService } from "./impersonation.service";
import {
  JWTTokenType,
  type SessionTokens,
  sessionTokenPayload,
} from "./tokens";

@Injectable()
export class PasswordlessLoginService {
  constructor(
    private authService: AuthService,
    private impersonationService: ImpersonationService,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async asAdmin(): Promise<SessionTokens> {
    return this.authService.sessionTokens(await this.firstAdmin());
  }

  /** The member's session as that admin impersonating them, so the app offers
   * switching members and going back to admin. */
  async asMember(memberId: number): Promise<SessionTokens> {
    return this.impersonationService.start({
      memberId,
      session: sessionTokenPayload({
        user: await this.firstAdmin(),
        tokenType: JWTTokenType.refresh,
      }),
    });
  }

  private async firstAdmin(): Promise<User> {
    const admin = await this.userRepository.findOne({
      where: { admin: true },
      order: { id: "ASC" },
    });
    if (!admin) throw new NotFoundException("There is no admin to log in as");
    return admin;
  }
}

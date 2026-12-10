import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { SessionService } from "../session.service";
import type { JwtRequest } from "../tokens";

/** Admits an admin by the session already on the request, where AdminGuard
 * reads the access token. Runs after RefreshTokenGuard, so that one token
 * proves both. */
@Injectable()
export class SessionAdminGuard implements CanActivate {
  constructor(private sessionService: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context.switchToHttp().getRequest<JwtRequest>();
    const account = await this.sessionService.currentUser(user);
    if (!account.admin) throw new UnauthorizedException();
    return true;
  }
}

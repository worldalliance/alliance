import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { SessionService } from "../session.service";
import type { JwtRequest } from "../tokens";

/** Admits an impersonation session whose admin is still a current admin. Runs
 * after AuthGuard, which puts the session on the request. */
@Injectable()
export class ImpersonatorGuard implements CanActivate {
  constructor(private sessionService: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context.switchToHttp().getRequest<JwtRequest>();
    await this.sessionService.assertImpersonator(user);
    return true;
  }
}

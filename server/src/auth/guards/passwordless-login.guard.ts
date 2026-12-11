import { deploymentSpec } from "@alliance/common/deployed-config";
import { CanActivate, Injectable, NotFoundException } from "@nestjs/common";
import { deploymentOf, env } from "../../config/env";

/** Admits anyone, but only on a deployment that offers login without a
 * password; everywhere else the route doesn't exist. */
@Injectable()
export class PasswordlessLoginGuard implements CanActivate {
  canActivate(): boolean {
    const deployment = deploymentOf({
      NODE_ENV: env("NODE_ENV"),
      DEPLOYMENT: env("DEPLOYMENT"),
    });
    if (!deployment || !deploymentSpec(deployment).passwordlessLogin) {
      throw new NotFoundException();
    }
    return true;
  }
}

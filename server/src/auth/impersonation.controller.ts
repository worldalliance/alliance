import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Request,
  Res,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOperation,
  ApiResponse,
} from "@nestjs/swagger";
import type { Response } from "express";
import { AuthService } from "./auth.service";
import { RefreshTokenGuard } from "./guards/refresh.guard";
import { SessionAdminGuard } from "./guards/session-admin.guard";
import { ImpersonationService } from "./impersonation.service";
import { siteUrlForRequest } from "./site-url";
import type { JwtRequest } from "./tokens";

@ApiBearerAuth()
@ApiCookieAuth()
@Controller("auth/impersonate")
export class ImpersonationController {
  constructor(
    private authService: AuthService,
    private impersonationService: ImpersonationService,
  ) {}

  @Get(":userId")
  // The answer holds a refresh token, which would outlive an access token.
  @UseGuards(RefreshTokenGuard, SessionAdminGuard)
  @ApiOperation({
    description: "Takes an admin's refresh token, not an access token.",
  })
  @ApiResponse({
    status: 302,
    description: "Redirects to frontend as the specified user",
  })
  async start(
    @Param("userId", ParseIntPipe) userId: number,
    @Request() req: JwtRequest,
    @Res() res: Response,
  ): Promise<void> {
    const { access_token, refresh_token } =
      await this.impersonationService.start({
        memberId: userId,
        session: req.user,
      });
    this.authService.setAuthCookies(res, access_token, refresh_token);
    res.redirect(siteUrlForRequest(req) + "/tasks");
  }
}

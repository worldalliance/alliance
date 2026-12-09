import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Request,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiCookieAuth, ApiResponse } from "@nestjs/swagger";
import type { Request as ExpressRequest, Response } from "express";
import { AuthService } from "./auth.service";
import { AdminGuard } from "./guards/admin.guard";
import { ImpersonationService } from "./impersonation.service";
import { siteUrlForRequest } from "./site-url";

@ApiBearerAuth()
@ApiCookieAuth()
@Controller("auth/impersonate")
export class ImpersonationController {
  constructor(
    private authService: AuthService,
    private impersonationService: ImpersonationService,
  ) {}

  @Get(":userId")
  @UseGuards(AdminGuard)
  @ApiResponse({
    status: 302,
    description: "Redirects to frontend as the specified user",
  })
  async start(
    @Param("userId", ParseIntPipe) userId: number,
    @Request() req: ExpressRequest,
    @Res() res: Response,
  ): Promise<void> {
    const { access_token, refresh_token } =
      await this.impersonationService.start(userId);
    this.authService.setAuthCookies(res, access_token, refresh_token);
    res.redirect(siteUrlForRequest(req) + "/tasks");
  }
}

import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Request,
  Res,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
} from "@nestjs/swagger";
import type { Request as ExpressRequest, Response } from "express";
import { AuthService } from "./auth.service";
import {
  ImpersonationCandidatesDto,
  ImpersonationCandidateSearchDto,
  StopImpersonatingResponseDto,
  ViewedMemberDto,
} from "./dto/impersonation.dto";
import { AllowedOriginGuard } from "./guards/allowed-origin.guard";
import { AuthGuard } from "./guards/auth.guard";
import { ImpersonatorGuard } from "./guards/impersonator.guard";
import { RefreshTokenGuard } from "./guards/refresh.guard";
import { SessionAdminGuard } from "./guards/session-admin.guard";
import { ImpersonationService } from "./impersonation.service";
import { siteUrlForRequest } from "./site-url";
import { extractRefreshToken, type JwtRequest } from "./tokens";

const SWAPS_SESSION = {
  description:
    "Takes the refresh token, not an access token, from one of our own sites. Answers 409, changing nothing, when the session isn't an impersonation of `viewedId`.",
};

@ApiBearerAuth()
@ApiCookieAuth()
@Controller("auth/impersonate")
export class ImpersonationController {
  constructor(
    private authService: AuthService,
    private impersonationService: ImpersonationService,
  ) {}

  // A POST, since access logs keep a query string and this one names members.
  @Post("members/search")
  @UseGuards(AuthGuard, ImpersonatorGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: ImpersonationCandidatesDto })
  async candidates(
    @Body() search: ImpersonationCandidateSearchDto,
  ): Promise<ImpersonationCandidatesDto> {
    return new ImpersonationCandidatesDto({
      candidates: await this.impersonationService.candidates(search.query),
    });
  }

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

  @Post("switch/:userId")
  @UseGuards(AllowedOriginGuard, RefreshTokenGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation(SWAPS_SESSION)
  @ApiOkResponse()
  async switchTo(
    @Param("userId", ParseIntPipe) userId: number,
    @Body() { viewedId }: ViewedMemberDto,
    @Request() req: JwtRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const { access_token, refresh_token } =
      await this.impersonationService.switchTo({
        memberId: userId,
        session: req.user,
        viewedId,
      });
    this.authService.setAuthCookies(res, access_token, refresh_token);
  }

  @Post("stop")
  @UseGuards(AllowedOriginGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation(SWAPS_SESSION)
  @ApiOkResponse({ type: StopImpersonatingResponseDto })
  async stop(
    @Body() { viewedId }: ViewedMemberDto,
    @Request() req: ExpressRequest,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StopImpersonatingResponseDto> {
    const own = await this.impersonationService.stop({
      refreshToken: extractRefreshToken(req),
      viewedId,
    });
    if (own) {
      this.authService.setAuthCookies(res, own.access_token, own.refresh_token);
    } else {
      this.authService.clearAuthCookies(res);
    }
    return new StopImpersonatingResponseDto(own !== null);
  }
}

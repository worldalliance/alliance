import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Res,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import type { Response } from "express";
import { AuthService } from "./auth.service";
import {
  ImpersonationCandidatesDto,
  ImpersonationCandidateSearchDto,
} from "./dto/impersonation.dto";
import { AllowedOriginGuard } from "./guards/allowed-origin.guard";
import { PasswordlessLoginGuard } from "./guards/passwordless-login.guard";
import { ImpersonationService } from "./impersonation.service";
import { PasswordlessLoginService } from "./passwordless-login.service";

@Controller("auth/passwordless")
@UseGuards(PasswordlessLoginGuard, AllowedOriginGuard)
export class PasswordlessLoginController {
  constructor(
    private authService: AuthService,
    private impersonationService: ImpersonationService,
    private passwordlessLoginService: PasswordlessLoginService,
  ) {}

  @Post("admin")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse()
  async asAdmin(@Res({ passthrough: true }) res: Response): Promise<void> {
    const { access_token, refresh_token } =
      await this.passwordlessLoginService.asAdmin();
    this.authService.setAuthCookies(res, access_token, refresh_token);
  }

  @Post("members/search")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: ImpersonationCandidatesDto })
  async members(
    @Body() search: ImpersonationCandidateSearchDto,
  ): Promise<ImpersonationCandidatesDto> {
    return new ImpersonationCandidatesDto({
      candidates: await this.impersonationService.candidates(search.query),
    });
  }

  @Post("members/:userId")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse()
  async asMember(
    @Param("userId", ParseIntPipe) userId: number,
    @Res({ passthrough: true }) res: Response,
  ): Promise<void> {
    const { access_token, refresh_token } =
      await this.passwordlessLoginService.asMember(userId);
    this.authService.setAuthCookies(res, access_token, refresh_token);
  }
}

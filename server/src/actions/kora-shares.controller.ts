import { Controller, Get, Request, UseGuards } from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import type { JwtRequest } from "src/auth/tokens";
import { AuthGuard } from "../auth/guards/auth.guard";
import { KoraSharedListDto } from "./dto/kora-share.dto";
import { KoraShareService } from "./kora-share.service";

@Controller("kora-shares")
export class KoraSharesController {
  constructor(private readonly shareService: KoraShareService) {}

  /** The statements the member has shared about their Kora reviews, newest first. */
  @Get()
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: KoraSharedListDto })
  async mine(@Request() req: JwtRequest): Promise<KoraSharedListDto> {
    return new KoraSharedListDto(
      await this.shareService.sharedBy(req.user.sub),
    );
  }
}

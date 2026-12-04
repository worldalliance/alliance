import { Body, Controller, Get, Put, Request, UseGuards } from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { AuthGuard } from "src/auth/guards/auth.guard";
import type { JwtRequest } from "src/auth/tokens";
import { InviteLinkDto, UpdateInviteLinkDto } from "./dto/invite-link.dto";
import { InviteLinkService } from "./invite-link.service";

@Controller("user")
export class UserInviteLinkController {
  constructor(private readonly inviteLinkService: InviteLinkService) {}

  @Get("invite-link")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: InviteLinkDto })
  async getInviteLink(@Request() req: JwtRequest): Promise<InviteLinkDto> {
    return new InviteLinkDto(
      await this.inviteLinkService.getInviteLink(req.user.sub),
    );
  }

  @Put("invite-link")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: InviteLinkDto })
  async updateInviteLink(
    @Body() body: UpdateInviteLinkDto,
    @Request() req: JwtRequest,
  ): Promise<InviteLinkDto> {
    return new InviteLinkDto(
      await this.inviteLinkService.setInviteCommunity({
        userId: req.user.sub,
        communityId: body.communityId,
      }),
    );
  }
}

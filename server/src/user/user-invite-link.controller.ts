import {
  Body,
  Controller,
  Get,
  Post,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { AuthGuard } from "src/auth/guards/auth.guard";
import type { JwtRequest } from "src/auth/tokens";
import {
  GetGroupInviteLinkDto,
  GroupInviteLinkDto,
  InviteLinkDto,
} from "./dto/invite-link.dto";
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

  @Post("invite-link/group")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: GroupInviteLinkDto })
  async getGroupInviteLink(
    @Body() body: GetGroupInviteLinkDto,
    @Request() req: JwtRequest,
  ): Promise<GroupInviteLinkDto> {
    return new GroupInviteLinkDto(
      await this.inviteLinkService.getGroupLinkCode({
        userId: req.user.sub,
        communityId: body.communityId,
      }),
    );
  }
}

import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse, ApiOperation } from "@nestjs/swagger";
import { AdminGuard } from "src/auth/guards/admin.guard";
import { AuthGuard } from "src/auth/guards/auth.guard";
import type { JwtRequest } from "src/auth/tokens";
import { MemberStatsDto } from "./dto/member-stats.dto";
import { MemberStatsService } from "./member-stats.service";

@Controller("memberStats")
export class MemberStatsController {
  constructor(private readonly memberStats: MemberStatsService) {}

  @Get("me")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: MemberStatsDto })
  @ApiOperation({ summary: "The signed-in member's task stats" })
  async getMine(@Request() req: JwtRequest): Promise<MemberStatsDto> {
    return new MemberStatsDto(
      await this.memberStats.computeForUser(req.user.sub),
    );
  }

  @Get("user/:userId")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: MemberStatsDto })
  @ApiOperation({
    summary: "A member's task stats, for previewing a form as them",
  })
  async getForUserAdmin(
    @Param("userId", ParseIntPipe) userId: number,
  ): Promise<MemberStatsDto> {
    return new MemberStatsDto(await this.memberStats.computeForUser(userId));
  }
}

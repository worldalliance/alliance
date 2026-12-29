import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse, ApiOperation } from "@nestjs/swagger";
import { AdminGuard } from "src/auth/guards/admin.guard";
import { AuthGuard } from "src/auth/guards/auth.guard";
import type { JwtRequest } from "src/auth/tokens";
import { MemberStatsDto, MemberStatsQueryDto } from "./dto/member-stats.dto";
import { MemberStatsService } from "./member-stats.service";

const statsRequest = (
  userId: number,
  { formId, from, to }: MemberStatsQueryDto,
) => ({ userId, formId: formId ?? null, period: { from, to } });

@Controller("memberStats")
export class MemberStatsController {
  constructor(private readonly memberStats: MemberStatsService) {}

  @Get("me")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: MemberStatsDto })
  @ApiOperation({ summary: "The signed-in member's task stats" })
  async getMine(
    @Request() req: JwtRequest,
    @Query() query: MemberStatsQueryDto,
  ): Promise<MemberStatsDto> {
    return new MemberStatsDto(
      await this.memberStats.computeForUser(statsRequest(req.user.sub, query)),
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
    @Query() query: MemberStatsQueryDto,
  ): Promise<MemberStatsDto> {
    return new MemberStatsDto(
      await this.memberStats.computeForUser(statsRequest(userId, query)),
    );
  }
}

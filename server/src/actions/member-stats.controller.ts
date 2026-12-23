import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiQuery } from "@nestjs/swagger";
import { AdminGuard } from "src/auth/guards/admin.guard";
import { AuthGuard } from "src/auth/guards/auth.guard";
import type { JwtRequest } from "src/auth/tokens";
import { MemberStatsDto } from "./dto/member-stats.dto";
import { MemberStatsService } from "./member-stats.service";

const FormIdQuery = () =>
  ApiQuery({
    name: "formId",
    type: Number,
    required: false,
    description: "The form showing the stats, whose own task they leave out",
  });

@Controller("memberStats")
export class MemberStatsController {
  constructor(private readonly memberStats: MemberStatsService) {}

  @Get("me")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: MemberStatsDto })
  @ApiOperation({ summary: "The signed-in member's task stats" })
  @FormIdQuery()
  async getMine(
    @Request() req: JwtRequest,
    @Query("formId", new ParseIntPipe({ optional: true })) formId?: number,
  ): Promise<MemberStatsDto> {
    return new MemberStatsDto(
      await this.memberStats.computeForUser({
        userId: req.user.sub,
        formId: formId ?? null,
      }),
    );
  }

  @Get("user/:userId")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: MemberStatsDto })
  @ApiOperation({
    summary: "A member's task stats, for previewing a form as them",
  })
  @FormIdQuery()
  async getForUserAdmin(
    @Param("userId", ParseIntPipe) userId: number,
    @Query("formId", new ParseIntPipe({ optional: true })) formId?: number,
  ): Promise<MemberStatsDto> {
    return new MemberStatsDto(
      await this.memberStats.computeForUser({ userId, formId: formId ?? null }),
    );
  }
}

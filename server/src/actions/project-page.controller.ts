import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse, ApiUnauthorizedResponse } from "@nestjs/swagger";
import { AuthOptionalGuard } from "src/auth/guards/authoptional.guard";
import type { JwtRequest } from "src/auth/tokens";
import { ProjectPageDto } from "./dto/project-page.dto";
import { ProjectPageService } from "./project-page.service";

@Controller("actions")
export class ProjectPageController {
  constructor(private readonly projectPage: ProjectPageService) {}

  @Get(":id/project-page")
  @UseGuards(AuthOptionalGuard)
  @ApiOkResponse({ type: ProjectPageDto })
  @ApiUnauthorizedResponse()
  async findOne(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
  ): Promise<ProjectPageDto> {
    return new ProjectPageDto(
      await this.projectPage.findPage({ actionId: id, userId: req.user?.sub }),
    );
  }
}

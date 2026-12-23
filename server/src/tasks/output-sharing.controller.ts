import {
  Body,
  Controller,
  Param,
  ParseIntPipe,
  Patch,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { AuthGuard } from "src/auth/guards/auth.guard";
import type { JwtRequest } from "src/auth/tokens";
import { FormResponseWriterService } from "./form-response-writer.service";
import { FormResponseDto, SetOutputSharingDto } from "./form.dto";

@Controller("tasks/myResponse/:responseId/sharing")
@UseGuards(AuthGuard)
export class OutputSharingController {
  constructor(
    private readonly formResponseWriterService: FormResponseWriterService,
  ) {}

  @Patch()
  @ApiOkResponse({ type: FormResponseDto })
  async update(
    @Param("responseId", ParseIntPipe) responseId: number,
    @Request() req: JwtRequest,
    @Body() body: SetOutputSharingDto,
  ): Promise<FormResponseDto> {
    return new FormResponseDto({
      response: await this.formResponseWriterService.setOutputSharing({
        responseId,
        userId: req.user.sub,
        sharePublicly: body.sharePublicly,
      }),
      memberId: req.user.sub,
    });
  }
}

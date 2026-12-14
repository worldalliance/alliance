import {
  Body,
  Controller,
  Param,
  ParseIntPipe,
  Post,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { AuthGuard } from "src/auth/guards/auth.guard";
import type { JwtRequest } from "src/auth/tokens";
import { FormSubmissionService } from "./form-submission.service";
import { FormResponseDto, SubmitFormDto } from "./form.dto";

@Controller("actions")
export class KoraWrapUpController {
  constructor(private readonly formSubmissionService: FormSubmissionService) {}

  /** Saves the member's answers to a completed Kora review action's wrap-up, listed with the task form's responses. */
  @Post(":id/kora-review/wrap-up")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: FormResponseDto })
  async submit(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
    @Body() body: SubmitFormDto,
  ): Promise<FormResponseDto> {
    return new FormResponseDto({
      response: await this.formSubmissionService.submitKoraWrapUp({
        actionId: id,
        userId: req.user.sub,
        submitFormDto: body,
      }),
      memberId: req.user.sub,
    });
  }
}

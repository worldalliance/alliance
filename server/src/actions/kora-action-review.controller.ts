import { ActionTaskKind } from "@alliance/common/actionTask";
import { KoraReviewPhase } from "@alliance/common/kora";
import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Put,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import type { JwtRequest } from "src/auth/tokens";
import {
  KoraActionReviewProgressDto,
  KoraReviewStateDto,
} from "src/kora/dto/kora-review.dto";
import { KoraReviewService } from "src/kora/kora-review.service";
import { AuthGuard } from "../auth/guards/auth.guard";
import {
  ActionActivityService,
  ActivityAlreadyExistsException,
} from "./action-activity.service";
import { ActionsService } from "./actions.service";
import {
  ChooseKoraShareDto,
  KoraShareDto,
  MaybeKoraShareDto,
} from "./dto/kora-share.dto";
import { KoraShareService } from "./kora-share.service";

/** Whether a visit in this phase completes the action: `Finished` again too, in case the completion event's attempt failed. */
const COMPLETES_ACTION: Record<KoraReviewPhase, boolean> = {
  [KoraReviewPhase.Reviewing]: false,
  [KoraReviewPhase.Finished]: true,
  [KoraReviewPhase.NoneLeft]: true,
  [KoraReviewPhase.NotActive]: false,
};

@Controller("actions")
export class KoraActionReviewController {
  constructor(
    private readonly actionsService: ActionsService,
    private readonly activityService: ActionActivityService,
    private readonly reviewService: KoraReviewService,
    private readonly shareService: KoraShareService,
  ) {}

  /** Starts or resumes the member's review for a Kora review action; once it is finished or nothing is left to review, completes the action. */
  @Get(":id/kora-review")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: KoraReviewStateDto })
  async state(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
  ): Promise<KoraReviewStateDto> {
    const userId = req.user.sub;
    const action = await this.actionsService.findOneOrFail({ id, userId });
    if (action.taskKind !== ActionTaskKind.KoraReview) {
      throw new NotFoundException("This action has no Kora review");
    }
    await this.activityService.ensureCompletionAllowed({
      action,
      userId,
      now: new Date(),
    });
    const state = await this.reviewService.forAction({ userId, actionId: id });
    if (COMPLETES_ACTION[state.phase]) {
      await this.activityService.completeAction(id, userId).catch((error) => {
        if (!(error instanceof ActivityAlreadyExistsException)) throw error;
      });
    }
    return new KoraReviewStateDto(state);
  }

  /** Reads only, so a task card can ask without starting a review. */
  @Get(":id/kora-review/progress")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: KoraActionReviewProgressDto })
  async progress(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
  ): Promise<KoraActionReviewProgressDto> {
    return new KoraActionReviewProgressDto(
      await this.reviewService.startedForAction({
        userId: req.user.sub,
        actionId: id,
      }),
    );
  }

  @Get(":id/kora-review/share")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: MaybeKoraShareDto })
  async share(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
  ): Promise<MaybeKoraShareDto> {
    const userId = req.user.sub;
    await this.actionsService.findOneOrFail({ id, userId });
    return new MaybeKoraShareDto(
      await this.shareService.forAction({ userId, actionId: id }),
    );
  }

  /** Shares the chosen statement on the member's completion card, or takes it down with `none`. */
  @Put(":id/kora-review/share")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: KoraShareDto })
  async chooseShare(
    @Param("id", ParseIntPipe) id: number,
    @Body() body: ChooseKoraShareDto,
    @Request() req: JwtRequest,
  ): Promise<KoraShareDto> {
    const userId = req.user.sub;
    await this.actionsService.findOneOrFail({ id, userId });
    return new KoraShareDto(
      await this.shareService.choose({
        userId,
        actionId: id,
        choice: body.choice,
      }),
    );
  }
}

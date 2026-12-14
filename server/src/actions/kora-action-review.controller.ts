import { ActionActivityType } from "@alliance/common/actionActivity";
import { ActionTaskKind } from "@alliance/common/actionTask";
import { KoraReviewPhase } from "@alliance/common/kora";
import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { AuthOptionalGuard } from "src/auth/guards/authoptional.guard";
import { Public } from "src/auth/public.decorator";
import type { JwtRequest } from "src/auth/tokens";
import {
  CurrentKoraActionDto,
  KoraActionReviewProgressDto,
  KoraReviewStateDto,
} from "src/kora/dto/kora-review.dto";
import { KoraReviewService } from "src/kora/kora-review.service";
import { AuthGuard } from "../auth/guards/auth.guard";
import {
  ActionActivityService,
  ActivityAlreadyExistsException,
  assertWithdrawalHasReason,
} from "./action-activity.service";
import { ActionVisibilityService } from "./action-visibility.service";
import { ActionsService } from "./actions.service";
import {
  ActionActivityDto,
  WithdrawActionDto,
} from "./dto/action-activity.dto";
import {
  KoraActionOutputDto,
  ShareKoraActionOutputDto,
} from "./dto/kora-action-output.dto";
import type { ParsedAction } from "./entities/action.entity";
import { KoraActionOutputService } from "./kora-action-output.service";

function assertKoraReview(action: ParsedAction): void {
  if (action.taskKind !== ActionTaskKind.KoraReview) {
    throw new NotFoundException("This action has no Kora review");
  }
}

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
    private readonly outputService: KoraActionOutputService,
    private readonly actionVisibility: ActionVisibilityService,
  ) {}

  /** Which action the Kora project's participants, who aren't members, see the task of. */
  @Get("kora-review/current")
  @UseGuards(AuthOptionalGuard)
  @Public()
  @ApiOkResponse({ type: CurrentKoraActionDto })
  async current(): Promise<CurrentKoraActionDto> {
    return new CurrentKoraActionDto(
      await this.actionVisibility.newestOpenKoraReviewActionId(),
    );
  }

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
    assertKoraReview(action);
    await this.actionVisibility.assertNotInPreview({ action, userId });
    const latest = await this.activityService.latestTerminalType({
      actionId: id,
      userId,
    });
    if (latest === ActionActivityType.USER_WONT_COMPLETE) {
      throw new ForbiddenException("You withdrew from this action");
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

  /** Withdraws the member from a Kora review action. Ratings they saved stay, and a pair they hold is released after the usual 24 hours. */
  @Post(":id/kora-review/withdraw")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: ActionActivityDto })
  async withdraw(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
    @Body() body: WithdrawActionDto,
  ): Promise<ActionActivityDto> {
    const userId = req.user.sub;
    assertWithdrawalHasReason(body);
    const action = await this.actionsService.findOneOrFail({ id, userId });
    assertKoraReview(action);
    const latest = await this.activityService.latestTerminalType({
      actionId: id,
      userId,
    });
    if (latest === ActionActivityType.USER_COMPLETED) {
      throw new BadRequestException("You have already completed this action");
    }
    return new ActionActivityDto(
      await this.activityService.createActionActivity({
        actionId: id,
        userId,
        type: ActionActivityType.USER_WONT_COMPLETE,
        declineReason: body.reason,
        isOutOfTime: body.outOfTime,
        isMoral: body.isMoral,
      }),
    );
  }

  /** Reads only, so a task card can ask without starting a review, or whether to offer more. */
  @Get(":id/kora-review/progress")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: KoraActionReviewProgressDto })
  async progress(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
  ): Promise<KoraActionReviewProgressDto> {
    return new KoraActionReviewProgressDto(
      await this.reviewService.progressForAction({
        userId: req.user.sub,
        actionId: id,
      }),
    );
  }

  /** The member's output for a Kora review action they completed, and whether others see it. */
  @Get(":id/kora-review/output")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: KoraActionOutputDto })
  async output(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
  ): Promise<KoraActionOutputDto> {
    return new KoraActionOutputDto(
      await this.outputService.forMember({
        actionId: id,
        userId: req.user.sub,
      }),
    );
  }

  /** Shares the member's Kora review output with other members, or stops sharing it. */
  @Post(":id/kora-review/share")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: KoraActionOutputDto })
  async share(
    @Param("id", ParseIntPipe) id: number,
    @Request() req: JwtRequest,
    @Body() body: ShareKoraActionOutputDto,
  ): Promise<KoraActionOutputDto> {
    return new KoraActionOutputDto(
      await this.outputService.setSharePublicly({
        actionId: id,
        userId: req.user.sub,
        sharePublicly: body.sharePublicly,
      }),
    );
  }
}

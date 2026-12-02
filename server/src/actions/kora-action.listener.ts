import { ActionActivityType } from "@alliance/common/actionActivity";
import { HttpException, Injectable, Logger } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import {
  KORA_ACTION_REVIEWED,
  type KoraActionReviewed,
} from "src/kora/kora-events";
import { ActionActivityService } from "./action-activity.service";

/** Completes a member's Kora review action once they finish the assignment they started from it, unless they withdrew from it. */
@Injectable()
export class KoraActionListener {
  private readonly logger = new Logger(KoraActionListener.name);

  constructor(private readonly activityService: ActionActivityService) {}

  @OnEvent(KORA_ACTION_REVIEWED, { async: true, promisify: true })
  async onActionReviewed({
    userId,
    actionId,
  }: KoraActionReviewed): Promise<void> {
    try {
      // A review left open in another tab can still finish after the member withdrew.
      const latest = await this.activityService.latestTerminalType({
        actionId,
        userId,
      });
      if (latest === ActionActivityType.USER_WONT_COMPLETE) return;
      await this.activityService.completeAction(actionId, userId);
    } catch (error) {
      // Already completed, or no longer open to this member: nothing to do.
      if (!(error instanceof HttpException)) {
        this.logger.error(
          `Couldn't complete Kora action ${actionId} for user ${userId}`,
          error,
        );
      }
    }
  }
}

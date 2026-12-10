import { Injectable } from "@nestjs/common";
import { WithoutOverlapping } from "@nestjs/locks";
import { Cron, CronExpression } from "@nestjs/schedule";
import { CronLease } from "src/leases/cron-lease";
import { VideoConversionsService } from "./video-conversions.service";

@Injectable()
export class VideoConversionsWorker {
  constructor(private readonly conversions: VideoConversionsService) {}

  @Cron(CronExpression.EVERY_30_SECONDS)
  @WithoutOverlapping({ key: CronLease.VideoConversions })
  async settle(): Promise<void> {
    await this.conversions.settle();
  }
}

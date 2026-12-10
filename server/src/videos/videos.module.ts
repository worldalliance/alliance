import { MediaConvertClient } from "@aws-sdk/client-mediaconvert";
import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { env } from "src/config/env";
import { S3Module } from "src/s3/s3.module";
import { User } from "src/user/entities/user.entity";
import { UserModule } from "src/user/user.module";
import { VideoConversion } from "./entities/video-conversion.entity";
import { Video } from "./entities/video.entity";
import { VideoConversionsController } from "./video-conversions.controller";
import { VideoConversionsService } from "./video-conversions.service";
import { VideoConversionsWorker } from "./video-conversions.worker";
import { VideosController } from "./videos.controller";
import { VideosService } from "./videos.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([Video, VideoConversion, User]),
    S3Module,
    forwardRef(() => UserModule),
  ],
  controllers: [VideosController, VideoConversionsController],
  providers: [
    VideosService,
    VideoConversionsService,
    VideoConversionsWorker,
    {
      provide: MediaConvertClient,
      useFactory: () => new MediaConvertClient({ region: env("AWS_REGION") }),
    },
  ],
  exports: [VideosService],
})
export class VideosModule {}

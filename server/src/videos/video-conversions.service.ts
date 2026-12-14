import { thrownStack } from "@alliance/common/errorMessage";
import { R, type Result } from "@alliance/common/result";
import {
  captionsProblem,
  extensionIn,
  VIDEO_CAPTIONS_EXTENSIONS,
  VIDEO_SOURCE_EXTENSIONS,
  VIDEO_SOURCE_MAX_BYTES,
  VIDEO_SOURCE_TYPE_PROBLEM,
  VideoCaptions,
  VideoConversionStatus,
  videoSourceSizeProblem,
} from "@alliance/common/video-conversion";
import { VIDEO_POSTER_FILENAME } from "@alliance/common/video-src";
import {
  CreateJobCommand,
  GetJobCommand,
  type Job,
  NotFoundException as JobNotFoundException,
  MediaConvertClient,
  ProbeCommand,
  UnprocessableEntityException as UnreadableFileException,
  BadRequestException as UnsupportedFileException,
} from "@aws-sdk/client-mediaconvert";
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { createPresignedPost } from "@aws-sdk/s3-presigned-post";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { randomUUID } from "crypto";
import { hoursToSeconds, subDays, subMinutes } from "date-fns";
import { lockForSave, writeUnderLive } from "src/datasources/soft-delete";
import { assertLeaseHeld } from "src/leases/cron-lease";
import type { Repository } from "src/utils/Repository";
import { isUniqueViolation } from "src/utils/db-errors";
import { In, IsNull, LessThan } from "typeorm";
import { assetsBucket } from "../s3/assets-bucket";
import {
  jobSettings,
  newOutputKey,
  POSTER_STILLS,
  readSource,
  UNREADABLE_FILE,
} from "./conversion-job";
import type {
  CreateVideoConversionDto,
  VideoConversionList,
  VideoConversionUpload,
} from "./dto/video-conversion.dto";
import {
  ONE_PROCESSING_INDEX,
  VideoConversion,
} from "./entities/video-conversion.entity";
import { Video } from "./entities/video.entity";
import {
  videoConversionConfig,
  type VideoConversionConfig,
} from "./video-conversion-config";
import { MASTER_PLAYLIST } from "./video-files";

const VIDEO_NOT_FOUND = "Video not found";
const START_FAILED = "The conversion couldn't start. Try again.";
const START_TIMEOUT_MINUTES = 5;
/** The sources bucket expires its objects after as long. */
const SOURCE_RETENTION_DAYS = 7;

const SOURCE_CONTENT_TYPES: Record<
  (typeof VIDEO_SOURCE_EXTENSIONS)[number],
  string
> = { ".mp4": "video/mp4", ".mov": "video/quicktime" };

/**
 * One start of a conversion. Each writes its own folder, which tells it from
 * a retry, so an answer that comes late can't touch the retry.
 */
type Attempt = Pick<VideoConversion, "id" | "outputKey">;

@Injectable()
export class VideoConversionsService {
  private readonly logger = new Logger(VideoConversionsService.name);

  constructor(
    @InjectRepository(VideoConversion)
    private readonly conversions: Repository<VideoConversion>,
    @InjectRepository(Video)
    private readonly videos: Repository<Video>,
    @Inject("S3_CLIENT") private readonly s3: S3Client,
    private readonly mediaConvert: MediaConvertClient,
  ) {}

  private requireConfig(): VideoConversionConfig {
    const config = videoConversionConfig();
    if (!config) {
      throw new ServiceUnavailableException(
        "Video conversion isn't available here",
      );
    }
    return config;
  }

  async list(): Promise<VideoConversionList> {
    const config = videoConversionConfig();
    if (!config) return { available: false, conversions: [] };
    return {
      available: true,
      conversions: await this.conversions.find({
        where: {
          sourceBucket: config.sourceBucket,
          status: In([
            VideoConversionStatus.Processing,
            VideoConversionStatus.Failed,
          ]),
        },
        order: { id: "DESC" },
      }),
    };
  }

  async get(id: number): Promise<VideoConversion> {
    const { sourceBucket } = this.requireConfig();
    const conversion = await this.conversions.findOne({
      where: { id, sourceBucket },
      relations: { video: true },
    });
    if (!conversion) throw new NotFoundException("Conversion not found");
    return conversion;
  }

  async create(
    input: CreateVideoConversionDto,
  ): Promise<VideoConversionUpload> {
    const { sourceBucket } = this.requireConfig();
    const extension = extensionIn(input.filename, VIDEO_SOURCE_EXTENSIONS);
    if (!extension) throw new BadRequestException(VIDEO_SOURCE_TYPE_PROBLEM);
    const captionsFile = this.captionsFile(input);
    if (input.videoId !== undefined) await this.requireVideo(input.videoId);

    const folder = randomUUID();
    const sourceKey = `${folder}/source${extension}`;
    const captionsKey =
      captionsFile && `${folder}/captions${captionsFile.extension}`;
    if (captionsKey) {
      await this.s3.send(
        new PutObjectCommand({
          Bucket: sourceBucket,
          Key: captionsKey,
          Body: captionsFile.text,
        }),
      );
    }
    const contentType = SOURCE_CONTENT_TYPES[extension];
    const { url, fields } = await createPresignedPost(this.s3, {
      Bucket: sourceBucket,
      Key: sourceKey,
      Conditions: [["content-length-range", 1, VIDEO_SOURCE_MAX_BYTES]],
      Fields: { "Content-Type": contentType },
      Expires: hoursToSeconds(1),
    });
    const conversion = await writeUnderLive(this.conversions.manager, {
      parents:
        input.videoId === undefined
          ? []
          : [{ target: Video, id: input.videoId, notFound: VIDEO_NOT_FOUND }],
      write: (em) =>
        em.save(
          em.create(VideoConversion, {
            videoId: input.videoId ?? null,
            originalFilename: input.filename,
            captions: input.captions,
            sourceBucket,
            sourceKey,
            captionsKey,
            outputKey: newOutputKey(),
          }),
        ),
    });
    return { id: conversion.id, url, fields };
  }

  private captionsFile(
    input: CreateVideoConversionDto,
  ): { extension: string; text: string } | null {
    if (input.captions !== VideoCaptions.Attached) return null;
    const extension = extensionIn(
      input.captionsFilename ?? "",
      VIDEO_CAPTIONS_EXTENSIONS,
    );
    if (!extension || input.captionsText === undefined) {
      throw new BadRequestException("Choose an .srt or .vtt caption file");
    }
    const problem = captionsProblem(input.captionsText);
    if (problem) throw new BadRequestException(problem);
    return { extension, text: input.captionsText };
  }

  private async requireVideo(id: number): Promise<void> {
    if (!(await this.videos.existsBy({ id }))) {
      throw new NotFoundException(VIDEO_NOT_FOUND);
    }
  }

  /** Starts an uploaded file's conversion, or a failed one's again. */
  async start(id: number): Promise<VideoConversion> {
    const config = this.requireConfig();
    const conversion = await this.get(id);
    const attempt: Attempt = { id, outputKey: newOutputKey() };
    if (!(await this.claim(attempt))) return this.get(id);

    const submitted = await R.fromPromiseFn(() =>
      this.submit({ ...conversion, ...attempt }, config),
    );
    if (!submitted.ok) {
      this.logger.error(
        `Could not start video conversion ${id}`,
        thrownStack(submitted.error),
      );
      await this.fail(attempt, START_FAILED);
    } else if (!submitted.value.ok) {
      await this.fail(attempt, submitted.value.error);
    } else {
      await this.conversions.update(
        { ...attempt, status: VideoConversionStatus.Processing },
        { jobId: submitted.value.value },
      );
    }
    return this.get(id);
  }

  /** Whether this call is the one to start it; a second click's isn't. */
  private async claim({ id, outputKey }: Attempt): Promise<boolean> {
    const claimed = await R.fromPromise(
      this.conversions.update(
        {
          id,
          status: In([
            VideoConversionStatus.Uploading,
            VideoConversionStatus.Failed,
          ]),
        },
        {
          status: VideoConversionStatus.Processing,
          outputKey,
          jobId: null,
          failureReason: null,
        },
      ),
    );
    if (claimed.ok) return claimed.value.affected === 1;
    if (isUniqueViolation(claimed.error, ONE_PROCESSING_INDEX)) {
      throw new ConflictException(
        "A new version of this video is already converting. Wait for it to finish, then try again.",
      );
    }
    throw claimed.error;
  }

  /** The job's id, or why the file can't be converted. */
  private async submit(
    conversion: VideoConversion,
    config: VideoConversionConfig,
  ): Promise<Result<string, string>> {
    const { id, sourceBucket, sourceKey, captionsKey, outputKey } = conversion;
    const size = await this.objectSize(sourceBucket, sourceKey);
    if (size === null) {
      return R.failure("The uploaded file isn't stored. Upload it again.");
    }
    const tooLarge = videoSourceSizeProblem(size);
    if (tooLarge) return R.failure(`${tooLarge}.`);
    const sourceUrl = `s3://${sourceBucket}/${sourceKey}`;
    const probed = await R.fromPromise(
      this.mediaConvert.send(
        new ProbeCommand({ InputFiles: [{ FileUrl: sourceUrl }] }),
      ),
    );
    if (!probed.ok) {
      if (
        probed.error instanceof UnreadableFileException ||
        probed.error instanceof UnsupportedFileException
      ) {
        return R.failure(UNREADABLE_FILE);
      }
      throw probed.error;
    }
    const source = readSource(probed.value.ProbeResults?.[0]);
    if (!source.ok) return source;

    const { Job } = await this.mediaConvert.send(
      new CreateJobCommand({
        Queue: config.queueArn,
        Role: config.roleArn,
        ClientRequestToken: randomUUID(),
        UserMetadata: { videoConversionId: String(id) },
        Settings: jobSettings({
          sourceUrl,
          captionsUrl: captionsKey && `s3://${sourceBucket}/${captionsKey}`,
          outputBucket: assetsBucket(),
          outputKey,
          source: source.value,
        }),
      }),
    );
    if (!Job?.Id) throw new Error("MediaConvert created a job without an id");
    return R.success(Job.Id);
  }

  private async objectSize(
    bucket: string,
    key: string,
  ): Promise<number | null> {
    const head = await R.fromPromise(
      this.s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key })),
    );
    if (head.ok) return head.value.ContentLength ?? 0;
    if (head.error instanceof NotFound) return null;
    throw head.error;
  }

  private async fail(
    { id, outputKey }: Attempt,
    failureReason: string,
  ): Promise<void> {
    await this.conversions.update(
      { id, outputKey, status: VideoConversionStatus.Processing },
      { status: VideoConversionStatus.Failed, failureReason },
    );
  }

  /** Removes a failed conversion and its upload. */
  async dismiss(id: number): Promise<void> {
    const conversion = await this.get(id);
    const { affected } = await this.conversions.delete({
      id,
      status: VideoConversionStatus.Failed,
    });
    if (!affected) {
      throw new ConflictException("Only a failed conversion can be dismissed");
    }
    await this.deleteSource(conversion);
  }

  /** Settles conversions whose job ended, and forgets expired uploads. */
  async settle(): Promise<void> {
    const config = videoConversionConfig();
    if (!config) return;
    const { sourceBucket } = config;
    const now = new Date();
    await this.conversions.update(
      {
        sourceBucket,
        status: VideoConversionStatus.Processing,
        jobId: IsNull(),
        dateUpdated: LessThan(subMinutes(now, START_TIMEOUT_MINUTES)),
      },
      { status: VideoConversionStatus.Failed, failureReason: START_FAILED },
    );
    await this.conversions.delete({
      sourceBucket,
      status: In([
        VideoConversionStatus.Uploading,
        VideoConversionStatus.Failed,
      ]),
      dateCreated: LessThan(subDays(now, SOURCE_RETENTION_DAYS)),
    });
    const running = await this.conversions.findBy({
      sourceBucket,
      status: VideoConversionStatus.Processing,
    });
    for (const conversion of running) {
      assertLeaseHeld();
      if (conversion.jobId === null) continue;
      const settled = await R.fromPromise(
        this.settleOne(conversion, conversion.jobId),
      );
      if (!settled.ok) {
        this.logger.error(
          `Could not settle video conversion ${conversion.id}`,
          thrownStack(settled.error),
        );
      }
    }
  }

  private async settleOne(
    conversion: VideoConversion,
    jobId: string,
  ): Promise<void> {
    const job = await this.findJob(jobId);
    const status = job?.Status;
    switch (status) {
      case "SUBMITTED":
      case "PROGRESSING":
        return;
      case "COMPLETE":
        return this.finish(conversion);
      case "ERROR":
      case "CANCELED":
      case undefined:
        this.logger.warn(
          `Video conversion ${conversion.id} ended with job status ${status}, error ${job?.ErrorCode}: ${job?.ErrorMessage}`,
        );
        return this.fail(
          conversion,
          job?.ErrorMessage
            ? `The file couldn't be converted: ${job.ErrorMessage}`
            : "The conversion stopped before it finished. Try again.",
        );
      default:
        throw new Error(`unknown job status: ${status satisfies never}`);
    }
  }

  private async findJob(jobId: string): Promise<Job | undefined> {
    const found = await R.fromPromise(
      this.mediaConvert.send(new GetJobCommand({ Id: jobId })),
    );
    if (found.ok) return found.value.Job;
    if (found.error instanceof JobNotFoundException) return undefined;
    throw found.error;
  }

  private async finish(conversion: VideoConversion): Promise<void> {
    const { id, videoId, outputKey, originalFilename } = conversion;
    const playlist = `${outputKey}/${MASTER_PLAYLIST}`;
    if ((await this.objectSize(assetsBucket(), playlist)) === null) {
      this.logger.error(`Video conversion ${id} wrote no ${playlist}`);
      return this.fail(
        conversion,
        "The conversion produced no playlist. Try again.",
      );
    }
    await this.storePoster(conversion);
    const size =
      (await this.objectSize(conversion.sourceBucket, conversion.sourceKey)) ??
      0;
    const finished = await this.conversions.manager.transaction(async (em) => {
      // The video comes first, as in its deletion, which takes this row too.
      if (
        videoId !== null &&
        !(await lockForSave(em, { target: Video, id: videoId }))
      ) {
        return false;
      }
      const { affected } = await em.update(
        VideoConversion,
        { id, outputKey, status: VideoConversionStatus.Processing },
        { status: VideoConversionStatus.Ready },
      );
      if (!affected) return false;
      if (videoId !== null) {
        await em.update(Video, videoId, {
          contentKey: outputKey,
          size,
          dateUpdated: new Date(),
        });
        return true;
      }
      const video = await em.save(
        em.create(Video, {
          key: outputKey,
          originalFilename,
          mime: "application/vnd.apple.mpegurl",
          size,
        }),
      );
      await em.update(VideoConversion, id, { videoId: video.id });
      return true;
    });
    if (finished) await this.deleteSource(conversion);
  }

  /** Best effort: the admin panel makes the poster of a video without one. */
  private async storePoster({ id, outputKey }: Attempt): Promise<void> {
    const bucket = assetsBucket();
    let failure: unknown;
    for (const still of POSTER_STILLS) {
      const copied = await R.fromPromise(
        this.s3.send(
          new CopyObjectCommand({
            Bucket: bucket,
            Key: `${outputKey}/${VIDEO_POSTER_FILENAME}`,
            CopySource: `${bucket}/${outputKey}/${still}`,
          }),
        ),
      );
      if (copied.ok) return;
      failure = copied.error;
    }
    this.logger.warn(
      `Could not store the poster of video conversion ${id}`,
      thrownStack(failure),
    );
  }

  /** Best effort: the bucket expires whatever is left. */
  private async deleteSource(conversion: VideoConversion): Promise<void> {
    const { id, sourceBucket, sourceKey, captionsKey } = conversion;
    for (const key of captionsKey ? [sourceKey, captionsKey] : [sourceKey]) {
      const deleted = await R.fromPromise(
        this.s3.send(
          new DeleteObjectCommand({ Bucket: sourceBucket, Key: key }),
        ),
      );
      if (!deleted.ok) {
        this.logger.warn(
          `Could not delete the source of video conversion ${id}`,
          thrownStack(deleted.error),
        );
      }
    }
  }
}

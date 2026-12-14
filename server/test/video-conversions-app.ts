import { setEnv } from "@alliance/common/set-env";
import {
  CreateJobCommand,
  GetJobCommand,
  MediaConvertClient,
  ProbeCommand,
} from "@aws-sdk/client-mediaconvert";
import {
  GetObjectCommand,
  HeadObjectCommand,
  NotFound,
  S3Client,
} from "@aws-sdk/client-s3";
import { Readable } from "stream";
import request from "supertest";
import { VideoConversion } from "../src/videos/entities/video-conversion.entity";
import { Video } from "../src/videos/entities/video.entity";
import { VideoConversionsService } from "../src/videos/video-conversions.service";
import { VideosModule } from "../src/videos/videos.module";
import {
  closeTestApp,
  createTestApp,
  type TestContext,
} from "./e2e-test-utils";

export const CONVERSION_ENV = {
  ASSETS_BUCKET: "assets",
  VIDEO_SOURCES_BUCKET: "sources",
  MEDIACONVERT_QUEUE_ARN: "queue",
  MEDIACONVERT_ROLE_ARN: "role",
  AWS_ACCESS_KEY_ID: "test",
  AWS_SECRET_ACCESS_KEY: "test",
};
export const SRT = "1\n00:00:01,000 --> 00:00:02,000\nHello\n";

/** A name one of the conversion's segments has. */
export const segmentIn = (outputKey: string) =>
  `${outputKey.replace("videos/", "playlist-")}_00001.ts`;

type Aws = {
  /** Parts of the keys S3 doesn't hold. */
  missing: Set<string>;
  job: { Status: string; ErrorMessage?: string };
  probeError: Error | null;
};

/** Registers hooks that start the videos app against a stand-in for AWS, so
 * call it once at a spec file's top level. What it returns works only inside
 * hooks and tests. */
export function videoConversionsApp() {
  const saved = Object.fromEntries(
    Object.keys(CONVERSION_ENV).map((key) => [key, process.env[key]]),
  );
  let testContext: TestContext;
  const ctx = () => testContext;
  const videos = () => ctx().dataSource.getRepository(Video);
  const conversions = () => ctx().dataSource.getRepository(VideoConversion);
  const settle = () => ctx().app.get(VideoConversionsService).settle();
  const aws: Aws = {
    missing: new Set(),
    job: { Status: "PROGRESSING" },
    probeError: null,
  };
  const s3Send = jest.fn();
  const mediaConvertSend = jest.fn();

  beforeAll(async () => {
    for (const [key, value] of Object.entries(CONVERSION_ENV)) {
      setEnv(key, value);
    }
    testContext = await createTestApp([VideosModule]);
    jest
      .spyOn(ctx().app.get<S3Client>("S3_CLIENT"), "send")
      .mockImplementation(s3Send);
    jest
      .spyOn(ctx().app.get(MediaConvertClient), "send")
      .mockImplementation(mediaConvertSend);
  }, 50000);

  beforeEach(() => {
    aws.missing = new Set();
    aws.job = { Status: "PROGRESSING" };
    aws.probeError = null;
    s3Send.mockReset().mockImplementation(async (command) => {
      if (command instanceof HeadObjectCommand) {
        if (
          [...aws.missing].some((part) => command.input.Key?.includes(part))
        ) {
          throw new NotFound({ message: "missing", $metadata: {} });
        }
        return { ContentLength: 60_000_000 };
      }
      if (command instanceof GetObjectCommand) {
        return { Body: Readable.from(Buffer.from(command.input.Key ?? "")) };
      }
      return {};
    });
    mediaConvertSend.mockReset().mockImplementation(async (command) => {
      if (command instanceof ProbeCommand) {
        if (aws.probeError) throw aws.probeError;
        return {
          ProbeResults: [
            {
              Container: {
                Format: "mp4",
                Duration: 60,
                Tracks: [
                  {
                    TrackType: "video",
                    VideoProperties: { Width: 1920, Height: 1080 },
                  },
                ],
              },
            },
          ],
        };
      }
      if (command instanceof CreateJobCommand) return { Job: { Id: "job-1" } };
      if (command instanceof GetJobCommand) return { Job: aws.job };
      throw new Error("unexpected MediaConvert call");
    });
  });

  afterEach(async () => {
    await videos().query("DELETE FROM video_conversion");
    await videos().query("DELETE FROM video");
  });

  afterAll(async () => {
    await closeTestApp(ctx().app);
    for (const [key, value] of Object.entries(saved)) setEnv(key, value);
  });

  const call = (method: "get" | "post" | "delete", path: string) =>
    request(ctx().app.getHttpServer())
      [method](path)
      .set("Authorization", `Bearer ${ctx().adminAccessToken}`);

  async function create(body: Record<string, unknown> = {}): Promise<number> {
    const response = await call("post", "/video-conversions")
      .send({ filename: "clip.mp4", captions: "not_needed", ...body })
      .expect(200);
    return response.body.id;
  }

  async function start(id: number) {
    const response = await call(
      "post",
      `/video-conversions/${id}/start`,
    ).expect(200);
    return response.body;
  }

  return {
    ctx,
    videos,
    conversions,
    settle,
    aws,
    s3Send,
    mediaConvertSend,
    call,
    create,
    start,
  };
}

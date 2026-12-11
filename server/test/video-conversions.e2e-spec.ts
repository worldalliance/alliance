import { setEnv } from "@alliance/common/set-env";
import {
  VIDEO_SOURCE_MAX_BYTES,
  VideoConversionStatus,
} from "@alliance/common/video-conversion";
import {
  BadRequestException,
  CreateJobCommand,
  UnprocessableEntityException,
} from "@aws-sdk/client-mediaconvert";
import { CopyObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { subDays, subMinutes } from "date-fns";
import request from "supertest";
import {
  CONVERSION_ENV,
  SRT,
  videoConversionsApp,
} from "./video-conversions-app";

describe("Video conversions (e2e)", () => {
  const {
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
  } = videoConversionsApp();

  it("refuses everyone but admins", async () => {
    const server = ctx().app.getHttpServer();
    for (const pending of [
      request(server).get("/video-conversions"),
      request(server).get("/video-conversions/1"),
      request(server).post("/video-conversions"),
      request(server).post("/video-conversions/1/start"),
      request(server).delete("/video-conversions/1"),
    ]) {
      await pending.expect(401);
    }
    await request(server)
      .post("/video-conversions")
      .set("Authorization", `Bearer ${ctx().accessToken}`)
      .send({ filename: "clip.mp4", captions: "not_needed" })
      .expect((response) => expect([401, 403]).toContain(response.status));
  });

  it("signs an upload S3 limits to 1 GB, under a key of the server's", async () => {
    const response = await call("post", "/video-conversions")
      .send({ filename: "../clip.MOV", captions: "in_picture" })
      .expect(201);
    expect(response.body.url).toContain("sources");
    expect(response.body.fields.key).toMatch(/^[0-9a-f-]{36}\/source\.mov$/);
    const policy = JSON.parse(
      Buffer.from(response.body.fields.Policy, "base64").toString(),
    );
    expect(policy.conditions).toContainEqual([
      "content-length-range",
      1,
      VIDEO_SOURCE_MAX_BYTES,
    ]);
  });

  it("refuses other files and captions it can't read", async () => {
    for (const body of [
      { filename: "clip.avi", captions: "not_needed" },
      { filename: "clip.mp4" },
      { filename: "clip.mp4", captions: "attached" },
      {
        filename: "clip.mp4",
        captions: "attached",
        captionsFilename: "clip.srt",
        captionsText: "no timings",
      },
    ]) {
      await call("post", "/video-conversions").send(body).expect(400);
    }
    expect(await conversions().count()).toBe(0);
  });

  it("makes a video only once its files exist, then deletes the source", async () => {
    const id = await create({
      captions: "attached",
      captionsFilename: "clip.srt",
      captionsText: SRT,
    });
    expect(await start(id)).toMatchObject({
      status: VideoConversionStatus.Processing,
      videoId: null,
    });
    await settle();
    expect(await videos().count()).toBe(0);

    aws.job = { Status: "COMPLETE" };
    await settle();

    const [video] = await videos().find();
    expect(video).toMatchObject({
      originalFilename: "clip.mp4",
      key: expect.stringMatching(/^videos\/\d+$/),
      contentKey: null,
      size: 60_000_000,
    });
    const finished = await call("get", `/video-conversions/${id}`).expect(200);
    expect(finished.body).toMatchObject({
      status: VideoConversionStatus.Ready,
      videoId: video.id,
      videoKey: video.key,
    });
    const deleted = s3Send.mock.calls
      .map(([command]) => command)
      .filter((command) => command instanceof DeleteObjectCommand)
      .map((command) => command.input);
    expect(deleted).toEqual([
      { Bucket: "sources", Key: expect.stringMatching(/source\.mp4$/) },
      { Bucket: "sources", Key: expect.stringMatching(/captions\.srt$/) },
    ]);
  });

  it("stores a poster with the files, from the first frame of a short video", async () => {
    const id = await create();
    await start(id);
    aws.job = { Status: "COMPLETE" };
    const copies: (string | undefined)[] = [];
    const answer = s3Send.getMockImplementation();
    s3Send.mockImplementation(async (command) => {
      if (command instanceof CopyObjectCommand) {
        copies.push(command.input.CopySource);
        if (copies.length === 1) throw new Error("no second frame");
      }
      return answer?.(command);
    });
    await settle();
    const { outputKey, status } = await conversions().findOneByOrFail({ id });
    expect(status).toBe(VideoConversionStatus.Ready);
    expect(copies).toEqual([
      `assets/${outputKey}/poster.0000001.jpg`,
      `assets/${outputKey}/poster.0000000.jpg`,
    ]);
  });

  it("ignores a start that answers after its retry began", async () => {
    const id = await create();
    const answers: ((id: string) => void)[] = [];
    const answer = mediaConvertSend.getMockImplementation();
    mediaConvertSend.mockImplementation((command) =>
      command instanceof CreateJobCommand
        ? new Promise((resolve) =>
            answers.push((jobId) => resolve({ Job: { Id: jobId } })),
          )
        : answer?.(command),
    );
    const submitted = async (count: number) => {
      while (answers.length < count) await Bun.sleep(5);
    };
    const first = start(id);
    await submitted(1);
    await conversions().update(id, { status: VideoConversionStatus.Failed });
    const retry = start(id);
    await submitted(2);
    answers[1]("retry");
    await retry;
    answers[0]("stale");
    await first;

    expect(await conversions().findOneByOrFail({ id })).toMatchObject({
      status: VideoConversionStatus.Processing,
      jobId: "retry",
    });
    const folders = mediaConvertSend.mock.calls
      .map(([command]) => command)
      .filter((command) => command instanceof CreateJobCommand)
      .map(
        (command) =>
          command.input.Settings?.OutputGroups?.[0].OutputGroupSettings
            ?.HlsGroupSettings?.Destination,
      );
    expect(new Set(folders).size).toBe(2);
  });

  it("starts one job however often start is pressed", async () => {
    const id = await create();
    await Promise.all([start(id), start(id)]);
    await start(id);
    const jobs = mediaConvertSend.mock.calls.filter(
      ([command]) => command instanceof CreateJobCommand,
    );
    expect(jobs).toHaveLength(1);
  });

  it.each([
    new UnprocessableEntityException({ message: "malformed", $metadata: {} }),
    new BadRequestException({ message: "unsupported type", $metadata: {} }),
  ])("says a damaged file is damaged, keeps it, and retries", async (error) => {
    const id = await create();
    aws.probeError = error;
    expect(await start(id)).toMatchObject({
      status: VideoConversionStatus.Failed,
      failureReason: expect.stringContaining("damaged"),
    });
    const list = await call("get", "/video-conversions").expect(200);
    expect(list.body).toMatchObject({ available: true, conversions: [{ id }] });

    aws.probeError = null;
    expect(await start(id)).toMatchObject({
      status: VideoConversionStatus.Processing,
      failureReason: null,
    });
  });

  it("fails when nothing was uploaded, or the job fails", async () => {
    aws.missing.add("source.mp4");
    const never = await create();
    expect(await start(never)).toMatchObject({
      failureReason: "The uploaded file isn't stored. Upload it again.",
    });

    aws.missing.clear();
    const id = await create();
    await start(id);
    aws.job = { Status: "ERROR", ErrorMessage: "Bad input" };
    await settle();
    const failed = await call("get", `/video-conversions/${id}`).expect(200);
    expect(failed.body).toMatchObject({
      status: VideoConversionStatus.Failed,
      failureReason: "The file couldn't be converted: Bad input",
    });
  });

  it("leaves another environment's conversions alone", async () => {
    const id = await create();
    await start(id);
    await conversions().update(id, { sourceBucket: "production-sources" });
    aws.job = { Status: "COMPLETE" };
    await settle();
    expect(await conversions().findOneByOrFail({ id })).toMatchObject({
      status: VideoConversionStatus.Processing,
    });
    await call("get", `/video-conversions/${id}`).expect(404);
    const list = await call("get", "/video-conversions").expect(200);
    expect(list.body.conversions).toEqual([]);
  });

  it("fails an interrupted start and forgets expired uploads", async () => {
    const interrupted = await create();
    const abandoned = await create();
    await conversions().query(
      `UPDATE video_conversion SET status = 'processing', "dateUpdated" = $2 WHERE id = $1`,
      [interrupted, subMinutes(new Date(), 6)],
    );
    await conversions().query(
      `UPDATE video_conversion SET "dateCreated" = $2 WHERE id = $1`,
      [abandoned, subDays(new Date(), 8)],
    );
    await settle();
    expect(await conversions().find()).toMatchObject([
      { id: interrupted, status: VideoConversionStatus.Failed },
    ]);
  });

  it("dismisses a failed conversion only", async () => {
    const id = await create();
    await start(id);
    await call("delete", `/video-conversions/${id}`).expect(409);
    aws.job = { Status: "ERROR" };
    await settle();
    await call("delete", `/video-conversions/${id}`).expect(200);
    expect(await conversions().count()).toBe(0);
  });

  it("is off where the server has no conversion settings", async () => {
    setEnv("MEDIACONVERT_QUEUE_ARN", undefined);
    try {
      const list = await call("get", "/video-conversions").expect(200);
      expect(list.body).toEqual({ available: false, conversions: [] });
      await call("post", "/video-conversions")
        .send({ filename: "clip.mp4", captions: "not_needed" })
        .expect(503);
    } finally {
      setEnv("MEDIACONVERT_QUEUE_ARN", CONVERSION_ENV.MEDIACONVERT_QUEUE_ARN);
    }
  });
});

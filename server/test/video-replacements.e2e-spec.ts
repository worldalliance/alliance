import { PutObjectCommand } from "@aws-sdk/client-s3";
import request from "supertest";
import { VideosService } from "../src/videos/videos.service";
import { segmentIn, SRT, videoConversionsApp } from "./video-conversions-app";

describe("Replacing and playing converted videos (e2e)", () => {
  const { ctx, videos, conversions, settle, aws, s3Send, call, create, start } =
    videoConversionsApp();

  const existingVideo = () =>
    videos().save(
      videos().create({
        key: "videos/1",
        originalFilename: "old.m3u8",
        mime: "application/vnd.apple.mpegurl",
        size: 1,
      }),
    );

  const keyServed = async (videoId: number, filename: string) => {
    const response = await request(ctx().app.getHttpServer())
      .get(`/videos/${videoId}/${filename}`)
      .buffer(true)
      .parse((res, done) => {
        let text = "";
        res.on("data", (chunk: Buffer) => (text += chunk.toString()));
        res.on("end", () => done(null, text));
      });
    return response.body;
  };

  it("keeps the old version playing until the new one is ready, and for its viewers after", async () => {
    const video = await existingVideo();
    const id = await create({ videoId: video.id });
    await start(id);
    expect(await keyServed(video.id, "playlist.m3u8")).toBe(
      "videos/1/playlist.m3u8",
    );

    aws.job = { Status: "COMPLETE" };
    await settle();

    const { outputKey } = await conversions().findOneByOrFail({ id });
    const segment = segmentIn(outputKey);
    expect(await videos().findOneByOrFail({ id: video.id })).toMatchObject({
      key: "videos/1",
      contentKey: outputKey,
    });
    expect(await keyServed(video.id, "playlist.m3u8")).toBe(
      `${outputKey}/playlist.m3u8`,
    );
    for (const byHand of ["output3.ts", "playlist-7_00001.ts"]) {
      expect(await keyServed(video.id, byHand)).toBe(`videos/1/${byHand}`);
    }

    const next = await create({ videoId: video.id });
    await start(next);
    await settle();
    expect(await keyServed(video.id, segment)).toBe(`${outputKey}/${segment}`);
  });

  it("serves no other video's files", async () => {
    const id = await create();
    await start(id);
    aws.job = { Status: "COMPLETE" };
    await settle();
    const { outputKey } = await conversions().findOneByOrFail({ id });
    const segment = segmentIn(outputKey);
    const other = await existingVideo();
    expect(await keyServed(other.id, segment)).toBe(`videos/1/${segment}`);
  });

  it("refuses a replacement whose video was deleted as it began", async () => {
    const video = await existingVideo();
    const answer = s3Send.getMockImplementation();
    s3Send.mockImplementation(async (command) => {
      if (command instanceof PutObjectCommand) {
        await ctx().app.get(VideosService).deleteVideo(video.id);
      }
      return answer?.(command);
    });
    await call("post", "/video-conversions")
      .send({
        filename: "clip.mp4",
        captions: "attached",
        captionsFilename: "clip.srt",
        captionsText: SRT,
        videoId: video.id,
      })
      .expect(404);
    expect(await conversions().count()).toBe(0);
  });

  it("leaves a video alone when its replacement fails", async () => {
    const video = await existingVideo();
    const id = await create({ videoId: video.id });
    await start(id);
    aws.job = { Status: "ERROR" };
    await settle();
    expect(await videos().findOneByOrFail({ id: video.id })).toMatchObject({
      contentKey: null,
      dateUpdated: video.dateUpdated,
    });
  });

  it("converts one replacement of a video at a time", async () => {
    const video = await existingVideo();
    await start(await create({ videoId: video.id }));
    const second = await create({ videoId: video.id });
    await call("post", `/video-conversions/${second}/start`).expect(409);
    await call("post", `/videos/${video.id}/replace`)
      .attach("files", Buffer.from("#EXTM3U"), "playlist.m3u8")
      .expect(409);
  });

  it("takes files by hand while another environment's conversion runs", async () => {
    const video = await existingVideo();
    const id = await create({ videoId: video.id });
    await start(id);
    await conversions().update(id, { sourceBucket: "production-sources" });
    await call("post", `/videos/${video.id}/replace`)
      .attach("files", Buffer.from("#EXTM3U"), "playlist.m3u8")
      .expect(201);
  });

  it("refuses files by hand once a conversion finished during their upload", async () => {
    const video = await existingVideo();
    const answer = s3Send.getMockImplementation();
    s3Send.mockImplementation(async (command) => {
      if (command instanceof PutObjectCommand) {
        await videos().update(video.id, { contentKey: "videos/2" });
      }
      return answer?.(command);
    });
    await call("post", `/videos/${video.id}/replace`)
      .attach("files", Buffer.from("#EXTM3U"), "playlist.m3u8")
      .expect(409);
    expect(await videos().findOneByOrFail({ id: video.id })).toMatchObject({
      contentKey: "videos/2",
    });
  });

  it("plays files uploaded by hand over an earlier conversion", async () => {
    const video = await existingVideo();
    await videos().update(video.id, { contentKey: "videos/2" });
    await call("post", `/videos/${video.id}/replace`)
      .attach("files", Buffer.from("#EXTM3U"), "playlist.m3u8")
      .expect(201);
    expect(await keyServed(video.id, "playlist.m3u8")).toBe(
      "videos/1/playlist.m3u8",
    );
  });

  it("still plays a converted video that was deleted and restored", async () => {
    const id = await create();
    await start(id);
    aws.job = { Status: "COMPLETE" };
    await settle();
    const [video] = await videos().find();
    await call("delete", `/videos/${video.id}`).expect(200);
    await videos().restore(video.id);
    const segment = segmentIn(video.key);
    expect(await keyServed(video.id, segment)).toBe(`${video.key}/${segment}`);
  });
});

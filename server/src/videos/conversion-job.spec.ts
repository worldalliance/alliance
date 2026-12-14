import type {
  ProbeResult,
  VideoProperties,
} from "@aws-sdk/client-mediaconvert";
import {
  jobSettings,
  newOutputKey,
  outputKeyIn,
  readSource,
  UNREADABLE_FILE,
} from "./conversion-job";

function probe(
  video: Partial<VideoProperties> | null,
  container: Partial<ProbeResult["Container"]> = {},
): ProbeResult {
  return {
    Container: {
      Format: "mp4",
      Duration: 60,
      Tracks: [
        ...(video
          ? [
              {
                TrackType: "video" as const,
                VideoProperties: { Width: 1920, Height: 1080, ...video },
              },
            ]
          : []),
        { TrackType: "audio" as const },
      ],
      ...container,
    },
  };
}

describe("readSource", () => {
  it.each([
    ["1080p", {}, 1280],
    ["a small video", { Width: 640, Height: 360 }, 1280],
    ["portrait", { Width: 1080, Height: 1920 }, 406],
    ["a phone video stored sideways", { Rotation: 90 }, 406],
    [
      "anamorphic",
      {
        Width: 1440,
        Height: 1080,
        DisplayAspectRatio: { Numerator: 16, Denominator: 9 },
      },
      1280,
    ],
    ["odd dimensions", { Width: 853, Height: 479 }, 1282],
  ])("fits %s to 720 high", (_name, video, width) => {
    expect(readSource(probe(video))).toMatchObject({
      ok: true,
      value: { width },
    });
  });

  it.each([
    { Width: 1920, Height: 24 },
    { Width: 24, Height: 1920 },
  ])("refuses a shape MediaConvert can't output", (video) => {
    expect(readSource(probe(video))).toMatchObject({
      ok: false,
      error: expect.stringContaining("too wide or too narrow"),
    });
  });

  it("spots HDR and silence", () => {
    expect(
      readSource(probe({ TransferCharacteristics: "ARIB_B67" })),
    ).toMatchObject({ value: { hdr: true, hasAudio: true } });
    expect(readSource(probe({ BitDepth: 10 }))).toMatchObject({
      value: { hdr: true },
    });
    const silent = probe({});
    silent.Container?.Tracks?.pop();
    expect(readSource(silent)).toMatchObject({
      value: { hdr: false, hasAudio: false },
    });
  });

  it("allows ten minutes and refuses more", () => {
    expect(readSource(probe({}, { Duration: 600 })).ok).toBe(true);
    expect(readSource(probe({}, { Duration: 600.1 }))).toMatchObject({
      ok: false,
      error: expect.stringContaining("longer than 10 minutes"),
    });
  });

  it("refuses what isn't a readable MP4 or MOV video", () => {
    const unreadable = { ok: false, error: UNREADABLE_FILE };
    expect(readSource(undefined)).toMatchObject(unreadable);
    expect(readSource(probe({}, { Format: "matroska" }))).toMatchObject(
      unreadable,
    );
    expect(readSource(probe({ Width: undefined }))).toMatchObject(unreadable);
    expect(readSource(probe(null))).toMatchObject({
      ok: false,
      error: "This file has no video track.",
    });
  });
});

describe("outputKeyIn", () => {
  it("reads the folder from a conversion's files only", () => {
    const outputKey = newOutputKey();
    const name = outputKey.replace("videos/", "playlist-");
    for (const suffix of [".m3u8", "_00001.ts", "-captions_00001.vtt"]) {
      expect(outputKeyIn(`${name}${suffix}`)).toBe(outputKey);
    }
    for (const other of [
      "playlist.m3u8",
      "playlist-7_00001.ts",
      "output3.ts",
      "poster.jpg",
    ]) {
      expect(outputKeyIn(other)).toBeUndefined();
    }
  });
});

describe("jobSettings", () => {
  const params = {
    sourceUrl: "s3://sources/a/source.mp4",
    captionsUrl: null,
    outputBucket: "assets",
    outputKey: "videos/12",
    source: { width: 1280, hasAudio: true, hdr: false },
  };

  it("names the master playlist.m3u8 and everything else after its folder", () => {
    const group = jobSettings(params).OutputGroups?.[0];
    expect(group?.OutputGroupSettings?.HlsGroupSettings?.Destination).toBe(
      "s3://assets/videos/12/playlist",
    );
    expect(group?.Outputs?.map((output) => output.NameModifier)).toEqual([
      "-12",
    ]);
  });

  it("names the type of its audio selector, which MediaConvert requires", () => {
    expect(jobSettings(params).Inputs?.[0].AudioSelectors).toMatchObject({
      Audio: { SelectorType: "TRACK", Tracks: [1] },
    });
  });

  it("leaves audio out for a silent source", () => {
    const settings = jobSettings({
      ...params,
      source: { ...params.source, hasAudio: false },
    });
    expect(settings.Inputs?.[0].AudioSelectors).toBeUndefined();
    expect(
      settings.OutputGroups?.[0].Outputs?.[0].AudioDescriptions,
    ).toBeUndefined();
  });

  it("adds a caption output of the uploaded file's type", () => {
    const settings = jobSettings({
      ...params,
      captionsUrl: "s3://sources/a/captions.srt",
    });
    expect(settings.Inputs?.[0].CaptionSelectors?.Captions).toMatchObject({
      SourceSettings: { SourceType: "SRT" },
    });
    expect(settings.OutputGroups?.[0].Outputs).toHaveLength(2);
  });
});

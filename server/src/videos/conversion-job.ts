import { R, type Result } from "@alliance/common/result";
import { VIDEO_SOURCE_MAX_MINUTES } from "@alliance/common/video-conversion";
import { VIDEO_POSTER_FILENAME } from "@alliance/common/video-src";
import type {
  JobSettings,
  Output,
  ProbeResult,
  Track,
  VideoDescription,
} from "@aws-sdk/client-mediaconvert";
import { randomInt } from "crypto";
import { minutesToSeconds } from "date-fns";
import { basename, extname } from "path";

const OUTPUT_HEIGHT = 720;
/** What MediaConvert accepts. */
const OUTPUT_WIDTH = { min: 32, max: 8192 };
const VIDEO_MAX_BITRATE = 1_800_000;
const AUDIO_BITRATE = 128_000;
const SEGMENT_SECONDS = 6;
const GOP_SECONDS = 2;

export const UNREADABLE_FILE =
  "This file is damaged or isn't an MP4 or MOV video. Export it again and upload the new file.";

export type SourceFacts = {
  /** The output's width in pixels. */
  width: number;
  hasAudio: boolean;
  hdr: boolean;
};

function outputWidth(video: Track): Result<number, string> {
  const { Width, Height, Rotation, DisplayAspectRatio } =
    video.VideoProperties ?? {};
  if (!Width || !Height) return R.failure(UNREADABLE_FILE);
  const stored =
    DisplayAspectRatio?.Numerator && DisplayAspectRatio.Denominator
      ? DisplayAspectRatio.Numerator / DisplayAspectRatio.Denominator
      : Width / Height;
  const sideways = Rotation === 90 || Rotation === 270;
  const ratio = sideways ? 1 / stored : stored;
  // H.264 in 4:2:0 needs even dimensions.
  const width = 2 * Math.round((OUTPUT_HEIGHT * ratio) / 2);
  return width < OUTPUT_WIDTH.min || width > OUTPUT_WIDTH.max
    ? R.failure(
        "This video is too wide or too narrow to convert. Crop it and upload the new file.",
      )
    : R.success(width);
}

/** What a job needs to know about its source, or why it can't be converted. */
export function readSource(
  probe: ProbeResult | undefined,
): Result<SourceFacts, string> {
  const { Format, Duration, Tracks = [] } = probe?.Container ?? {};
  if ((Format !== "mp4" && Format !== "quicktime") || !Duration) {
    return R.failure(UNREADABLE_FILE);
  }
  if (Duration > minutesToSeconds(VIDEO_SOURCE_MAX_MINUTES)) {
    return R.failure(
      `This video is longer than ${VIDEO_SOURCE_MAX_MINUTES} minutes. Shorten it and upload the new file.`,
    );
  }
  const video = Tracks.find((track) => track.TrackType === "video");
  if (!video) return R.failure("This file has no video track.");
  const width = outputWidth(video);
  if (!width.ok) return width;
  const { TransferCharacteristics: transfer, BitDepth = 8 } =
    video.VideoProperties ?? {};
  return R.success({
    width: width.value,
    hasAudio: Tracks.some((track) => track.TrackType === "audio"),
    // Probe leaves the transfer out for some HDR files.
    hdr: BitDepth > 8 || transfer === "SMPTE_2084" || transfer === "ARIB_B67",
  });
}

/**
 * A new folder for a job's files. Digits only, which `uploadedVideoKey`
 * recognizes in a form's src.
 */
export const newOutputKey = () =>
  `videos/${Date.now()}${randomInt(1000, 10_000)}`;

/**
 * The folder a requested file names: every file of a job but the master
 * playlist and the stills carries its folder's digits, so a name never means
 * two different files over a replaced video's life.
 */
export function outputKeyIn(filename: string): string | undefined {
  const digits = /^playlist-(\d{17})[-_.]/.exec(filename)?.[1];
  return digits && `videos/${digits}`;
}

const POSTER_NAME = basename(
  VIDEO_POSTER_FILENAME,
  extname(VIDEO_POSTER_FILENAME),
);

/**
 * The stills a job captures, best first. Videos often fade in from black, and
 * one under a second long has only the first frame.
 */
export const POSTER_STILLS = ["0000001", "0000000"].map(
  (frame) => `${POSTER_NAME}.${frame}.jpg`,
);

export function jobSettings(params: {
  sourceUrl: string;
  captionsUrl: string | null;
  outputBucket: string;
  outputKey: string;
  source: SourceFacts;
}): JobSettings {
  const { sourceUrl, captionsUrl, outputBucket, outputKey, source } = params;
  const suffix = `-${basename(outputKey)}`;
  const outputUrl = `s3://${outputBucket}/${outputKey}`;
  const picture: VideoDescription = {
    Width: source.width,
    Height: OUTPUT_HEIGHT,
    ScalingBehavior: "DEFAULT",
    ...(source.hdr && {
      VideoPreprocessors: {
        ColorCorrector: { ColorSpaceConversion: "FORCE_709" },
      },
    }),
  };
  const video: Output = {
    NameModifier: suffix,
    ContainerSettings: { Container: "M3U8" },
    VideoDescription: {
      ...picture,
      CodecSettings: {
        Codec: "H_264",
        H264Settings: {
          CodecProfile: "HIGH",
          CodecLevel: "AUTO",
          RateControlMode: "QVBR",
          QvbrSettings: { QvbrQualityLevel: 7 },
          MaxBitrate: VIDEO_MAX_BITRATE,
          QualityTuningLevel: "SINGLE_PASS_HQ",
          FramerateControl: "INITIALIZE_FROM_SOURCE",
          ParControl: "SPECIFIED",
          ParNumerator: 1,
          ParDenominator: 1,
          GopSize: GOP_SECONDS,
          GopSizeUnits: "SECONDS",
        },
      },
    },
    ...(source.hasAudio && {
      AudioDescriptions: [
        {
          AudioSourceName: "Audio",
          CodecSettings: {
            Codec: "AAC",
            AacSettings: {
              Bitrate: AUDIO_BITRATE,
              CodingMode: "CODING_MODE_2_0",
              SampleRate: 48_000,
            },
          },
        },
      ],
    }),
  };
  const captions: Output = {
    NameModifier: `${suffix}-captions`,
    ContainerSettings: { Container: "M3U8" },
    CaptionDescriptions: [
      {
        CaptionSelectorName: "Captions",
        LanguageCode: "ENG",
        LanguageDescription: "English",
        DestinationSettings: { DestinationType: "WEBVTT" },
      },
    ],
  };
  return {
    TimecodeConfig: { Source: "ZEROBASED" },
    Inputs: [
      {
        FileInput: sourceUrl,
        TimecodeSource: "ZEROBASED",
        VideoSelector: { Rotate: "AUTO" },
        ...(source.hasAudio && {
          AudioSelectors: {
            Audio: {
              DefaultSelection: "DEFAULT",
              SelectorType: "TRACK",
              Tracks: [1],
            },
          },
        }),
        ...(captionsUrl !== null && {
          CaptionSelectors: {
            Captions: {
              SourceSettings: {
                SourceType: captionsUrl.endsWith(".vtt") ? "WEBVTT" : "SRT",
                FileSourceSettings: { SourceFile: captionsUrl },
              },
            },
          },
        }),
      },
    ],
    OutputGroups: [
      {
        Name: "HLS",
        OutputGroupSettings: {
          Type: "HLS_GROUP_SETTINGS",
          HlsGroupSettings: {
            Destination: `${outputUrl}/playlist`,
            SegmentLength: SEGMENT_SECONDS,
            MinSegmentLength: 0,
            SegmentControl: "SEGMENTED_FILES",
            DirectoryStructure: "SINGLE_DIRECTORY",
            ManifestCompression: "NONE",
            CodecSpecification: "RFC_4281",
          },
        },
        Outputs: captionsUrl === null ? [video] : [video, captions],
      },
      {
        Name: "Poster",
        OutputGroupSettings: {
          Type: "FILE_GROUP_SETTINGS",
          FileGroupSettings: { Destination: `${outputUrl}/${POSTER_NAME}` },
        },
        Outputs: [
          {
            ContainerSettings: { Container: "RAW" },
            VideoDescription: {
              ...picture,
              CodecSettings: {
                Codec: "FRAME_CAPTURE",
                FrameCaptureSettings: {
                  FramerateNumerator: 1,
                  FramerateDenominator: 1,
                  MaxCaptures: POSTER_STILLS.length,
                  Quality: 80,
                },
              },
            },
          },
        ],
      },
    ],
  };
}

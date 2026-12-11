import { describe, expect, it } from "bun:test";
import {
  captionsProblem,
  extensionIn,
  VIDEO_CAPTIONS_MAX_BYTES,
  VIDEO_SOURCE_EXTENSIONS,
} from "./video-conversion";

describe("extensionIn", () => {
  it("ignores case and looks only at the end of the name", () => {
    expect(extensionIn("Clip.MP4", VIDEO_SOURCE_EXTENSIONS)).toBe(".mp4");
    expect(extensionIn("clip.mp4.exe", VIDEO_SOURCE_EXTENSIONS)).toBe(
      undefined,
    );
  });
});

describe("captionsProblem", () => {
  it("takes SubRip and WebVTT timings, with or without hours", () => {
    expect(captionsProblem("1\n00:00:01,000 --> 00:00:02,000\nHi")).toBeNull();
    expect(captionsProblem("WEBVTT\n\n00:01.000 --> 00:02.000\nHi")).toBeNull();
  });

  it("refuses text without timings and files over the limit", () => {
    expect(captionsProblem("Hi")).toBe(
      "The caption file has no timed captions",
    );
    expect(captionsProblem("x".repeat(VIDEO_CAPTIONS_MAX_BYTES + 1))).toBe(
      "The caption file is larger than 1 MB",
    );
  });
});

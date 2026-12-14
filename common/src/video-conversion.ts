export const VIDEO_SOURCE_MAX_BYTES = 1024 ** 3;
export const VIDEO_SOURCE_MAX_MINUTES = 10;
export const VIDEO_CAPTIONS_MAX_BYTES = 1024 ** 2;

export const VIDEO_SOURCE_EXTENSIONS = [".mp4", ".mov"] as const;
export const VIDEO_CAPTIONS_EXTENSIONS = [".srt", ".vtt"] as const;

export enum VideoConversionStatus {
  Uploading = "uploading",
  Processing = "processing",
  Ready = "ready",
  Failed = "failed",
}

/** What the admin said about a video's captions when uploading it. */
export enum VideoCaptions {
  Attached = "attached",
  InPicture = "in_picture",
  NotNeeded = "not_needed",
}

export function extensionIn<T extends string>(
  filename: string,
  extensions: readonly T[],
): T | undefined {
  const lower = filename.toLowerCase();
  return extensions.find((extension) => lower.endsWith(extension));
}

export const VIDEO_SOURCE_TYPE_PROBLEM = "Choose an .mp4 or .mov file";

export const videoSourceSizeProblem = (bytes: number): string | null =>
  bytes > VIDEO_SOURCE_MAX_BYTES
    ? "This file is larger than 1 GB. Export a smaller one"
    : null;

export const captionsSizeProblem = (bytes: number): string | null =>
  bytes > VIDEO_CAPTIONS_MAX_BYTES
    ? "The caption file is larger than 1 MB"
    : null;

/** What is wrong with a caption file's text, if anything. */
export function captionsProblem(text: string): string | null {
  const tooLarge = captionsSizeProblem(new TextEncoder().encode(text).length);
  if (tooLarge) return tooLarge;
  return /\d{2}:\d{2}[,.]\d{3}\s+-->\s+(\d{2}:)?\d{2}:\d{2}[,.]\d{3}/.test(text)
    ? null
    : "The caption file has no timed captions";
}

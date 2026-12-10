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

/** What is wrong with a caption file's text, if anything. */
export function captionsProblem(text: string): string | null {
  if (new TextEncoder().encode(text).length > VIDEO_CAPTIONS_MAX_BYTES) {
    return "The caption file is larger than 1 MB";
  }
  return /\d{2}:\d{2}[,.]\d{3}\s+-->\s+(\d{2}:)?\d{2}:\d{2}[,.]\d{3}/.test(text)
    ? null
    : "The caption file has no timed captions";
}

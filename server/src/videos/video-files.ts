import {
  MASTER_PLAYLIST,
  VIDEO_POSTER_FILENAME,
} from "@alliance/common/video-src";
import type { Video } from "./entities/video.entity";

export { MASTER_PLAYLIST };

/** The folder holding what the video plays now. */
export const currentFolder = (
  video: Pick<Video, "key" | "contentKey">,
): string => video.contentKey ?? video.key;

/**
 * The folder a file is in when its name carries no conversion's folder. One
 * that isn't rewritten per version belongs to files uploaded by hand, which a
 * viewer partway through them still asks for after a conversion took over.
 */
export function folderOf(
  video: Pick<Video, "key" | "contentKey">,
  filename: string,
): string {
  return filename === MASTER_PLAYLIST || filename === VIDEO_POSTER_FILENAME
    ? currentFolder(video)
    : video.key;
}

export function videoContentType(filename: string): string | undefined {
  if (filename.endsWith(".m3u8")) return "application/vnd.apple.mpegurl";
  if (filename.endsWith(".ts")) return "video/MP2T";
  if (filename.endsWith(".vtt")) return "text/vtt";
  return undefined;
}

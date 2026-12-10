/**
 * An uploaded video's storage key, or a direct storage url for one, which
 * forms saved while playback bypassed the api still name. Playing those
 * through the api is what makes a deleted video unavailable.
 */
const UPLOADED_VIDEO_SOURCE =
  /^(?:https:\/\/[a-z0-9-]+\.cloudfront\.net\/)?(videos\/\d+)\/?$/;

export function uploadedVideoKey(src: string): string | undefined {
  return UPLOADED_VIDEO_SOURCE.exec(src)?.[1];
}

/** The playlist the players ask for, which names the others. */
export const MASTER_PLAYLIST = "playlist.m3u8";

/** Why a hand-made set of HLS files can't play, if its master is missing. */
export function masterPlaylistProblem(
  filenames: readonly string[],
): string | null {
  return filenames.includes(MASTER_PLAYLIST)
    ? null
    : `Include ${MASTER_PLAYLIST}, the main playlist the video player asks for`;
}

/** The still stored beside an uploaded video's playlist. */
export const VIDEO_POSTER_FILENAME = "poster.jpg";

export function videoPosterUrl({
  videoId,
  apiUrl,
}: {
  videoId: number;
  apiUrl: string;
}): string {
  return `${apiUrl}/videos/${videoId}/${VIDEO_POSTER_FILENAME}`;
}

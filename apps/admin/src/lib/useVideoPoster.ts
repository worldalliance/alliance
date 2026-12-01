import { VIDEO_POSTER_FILENAME } from "@alliance/common/video-src";
import {
  videosSetVideoPosterAdmin,
  videosStreamVideoFile,
} from "@alliance/shared/client";
import { statusError } from "@alliance/shared/lib/hey-api";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { videoManifestUrl } from "@alliance/shared/lib/useVideoSource";
import { captureVideoFrame } from "@alliance/sharedweb/lib/captureVideoFrame";
import { getApiUrl } from "@alliance/sharedweb/lib/config";
import { useQuery } from "@tanstack/react-query";

async function hasPoster(videoId: number): Promise<boolean> {
  const { response } = await videosStreamVideoFile({
    path: { id: videoId, filename: VIDEO_POSTER_FILENAME },
    parseAs: "blob",
    // A replaced video's old poster can still be in the browser's cache.
    cache: "no-store",
  });
  if (response.ok) return true;
  if (response.status === 404) return false;
  throw statusError("Couldn't check for a poster", response);
}

/** Stores a still for an uploaded video that has none, for update cards to show. */
export function useVideoPoster(videoId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.videoPoster(videoId ?? 0),
    enabled: videoId !== undefined,
    staleTime: Infinity,
    retry: false,
    queryFn: async () => {
      if (videoId === undefined) throw new Error("No video");
      if (await hasPoster(videoId)) return true;
      const manifestUrl = videoManifestUrl({
        src: "",
        videoId,
        apiUrl: getApiUrl(),
      });
      if (!manifestUrl) throw new Error(`Video ${videoId} has no playlist`);
      const file = await captureVideoFrame(manifestUrl);
      await videosSetVideoPosterAdmin({
        path: { id: videoId },
        body: { file },
        throwOnError: true,
      });
      return true;
    },
  });
}

import {
  videoConversionsCreateVideoConversionAdmin,
  videoConversionsDismissVideoConversionAdmin,
  videoConversionsGetVideoConversionAdmin,
  videoConversionsListVideoConversionsAdmin,
  videoConversionsStartVideoConversionAdmin,
} from "@alliance/shared/client";
import type {
  CreateVideoConversionDto,
  VideoConversionDto,
} from "@alliance/shared/client/types.gen";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { milliseconds } from "date-fns";
import { postFileToStorage } from "./postFileToStorage";

const POLL_MS = milliseconds({ seconds: 5 });

/** The conversions still running and those that failed. */
export function useVideoConversionsAdmin() {
  return useQuery({
    queryKey: queryKeys.videoConversionsAdmin(),
    queryFn: () =>
      videoConversionsListVideoConversionsAdmin({ throwOnError: true }).then(
        (r) => r.data,
      ),
    refetchInterval: (query) =>
      query.state.data?.conversions.some(
        (conversion) => conversion.status === "processing",
      )
        ? POLL_MS
        : false,
  });
}

export function useVideoConversionAdmin(id: number | null) {
  return useQuery({
    queryKey: queryKeys.videoConversionAdmin(id ?? 0),
    queryFn: () =>
      videoConversionsGetVideoConversionAdmin({
        path: { id: id ?? 0 },
        throwOnError: true,
      }).then((r) => r.data),
    enabled: id !== null,
    refetchInterval: (query) =>
      query.state.data?.status === "processing" ? POLL_MS : false,
  });
}

/** Refetches what a finished conversion changes. */
export function invalidateConvertedVideo(
  queryClient: QueryClient,
  videoId: number | null,
) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.videosAdmin() }),
    queryClient.invalidateQueries({
      queryKey: queryKeys.videoConversionsAdmin(),
    }),
    ...(videoId === null
      ? []
      : [
          queryClient.invalidateQueries({
            queryKey: queryKeys.videoAdmin(videoId),
          }),
          queryClient.invalidateQueries({
            queryKey: queryKeys.videoPoster(videoId),
          }),
        ]),
  ]);
}

function recordStarted(queryClient: QueryClient, started: VideoConversionDto) {
  queryClient.setQueryData(queryKeys.videoConversionAdmin(started.id), started);
  return queryClient.invalidateQueries({
    queryKey: queryKeys.videoConversionsAdmin(),
  });
}

const start = (id: number) =>
  videoConversionsStartVideoConversionAdmin({
    path: { id },
    throwOnError: true,
  }).then((r) => r.data);

export type VideoUpload = {
  file: File;
  request: Omit<CreateVideoConversionDto, "filename">;
  onProgress: (fraction: number) => void;
  /** Storage has the file: from here `signal` no longer stops it. */
  onStored: (conversionId: number) => void;
  signal: AbortSignal;
};

/**
 * Uploads a video to storage and starts its conversion. The upload outlives
 * the component that began it, so `onError` runs even once that is gone.
 */
export function useUploadVideoAdmin(params: {
  onError: (error: Error, upload: VideoUpload) => void;
}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (upload: VideoUpload) => {
      const { file, request, onProgress, onStored, signal } = upload;
      // One per upload, so one that ends leaves another's in place.
      const warn = (event: BeforeUnloadEvent) => event.preventDefault();
      window.addEventListener("beforeunload", warn);
      try {
        const { data } = await videoConversionsCreateVideoConversionAdmin({
          body: { ...request, filename: file.name },
          throwOnError: true,
          signal,
        });
        await postFileToStorage({
          url: data.url,
          fields: data.fields,
          file,
          onProgress,
          signal,
        });
        signal.throwIfAborted();
        onStored(data.id);
        return await start(data.id);
      } finally {
        window.removeEventListener("beforeunload", warn);
      }
    },
    onSuccess: (started) => recordStarted(queryClient, started),
    onError: params.onError,
  });
}

export function useRetryVideoConversionAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: start,
    onSuccess: (started) => recordStarted(queryClient, started),
  });
}

export function useDismissVideoConversionAdmin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      videoConversionsDismissVideoConversionAdmin({
        path: { id },
        throwOnError: true,
      }),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: queryKeys.videoConversionsAdmin(),
      }),
  });
}

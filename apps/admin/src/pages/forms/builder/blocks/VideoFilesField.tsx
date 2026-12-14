import { refusalMessage } from "@alliance/common/errorMessage";
import { masterPlaylistProblem } from "@alliance/common/video-src";
// eslint-disable-next-line api-client/named-hooks-only -- file upload; its result is used once, not cached
import { videosUploadVideoAdmin } from "@alliance/shared/client";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { uploadSessionExpiredMessage } from "../../../../lib/sessionExpired";
import { FileInput } from "../../../../ui/FileInput";
import { Field } from "../../../../ui/templates/Form";

const NO_FILES: File[] = [];

/** Uploads HLS files made by hand. */
export function VideoFilesField<Target>({
  target,
  onUploaded,
}: {
  /** What the files are for, read when they're picked. */
  target: () => Target;
  onUploaded: (video: { src: string; videoId: number }, target: Target) => void;
}) {
  const queryClient = useQueryClient();
  // Handing the input an empty list again lets the same files be picked twice.
  const [picked, setPicked] = useState<File[]>(NO_FILES);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const upload = async (files: File[]) => {
    if (files.length === 0) return;
    const uploadedFor = target();
    setPicked(files);

    const problem = masterPlaylistProblem(files.map((file) => file.name));
    if (problem) {
      setUploadError(problem);
      setPicked(NO_FILES);
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    try {
      const { data, error, response } = await videosUploadVideoAdmin({
        body: { files },
      });

      if (data === undefined) {
        setUploadError(
          refusalMessage({
            status: response.status,
            error,
            fallback: `Upload failed with status ${response.status}`,
            sessionExpired: uploadSessionExpiredMessage,
          }),
        );
      } else {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.videosAdmin(),
        });
        onUploaded({ src: data.key, videoId: data.id }, uploadedFor);
      }
    } catch {
      setUploadError("Upload failed");
    }
    setIsUploading(false);
    setPicked(NO_FILES);
  };

  return (
    <div className="flex flex-col gap-2">
      <Field
        label="Video files"
        help="Choose playlist.m3u8 with the other playlists, .ts segments and any .vtt files."
        error={uploadError}
      >
        {(control) => (
          <FileInput
            {...control}
            multiple
            accept=".m3u8,.ts,.vtt"
            value={picked}
            onChange={(files) => void upload(files)}
            disabled={isUploading}
          />
        )}
      </Field>
      {isUploading && (
        <p role="status" className="text-caption text-fg-muted">
          Uploading…
        </p>
      )}
    </div>
  );
}

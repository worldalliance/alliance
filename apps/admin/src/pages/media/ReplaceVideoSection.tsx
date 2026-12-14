import { thrownRefusalMessage } from "@alliance/shared/lib/hey-api";
import { useState } from "react";
import { VideoUploadForm } from "../../components/VideoUploadForm";
import { VideoUploadOptions } from "../../components/VideoUploadOptions";
import { countOf } from "../../lib/formatNumber";
import { uploadSessionExpiredMessage } from "../../lib/sessionExpired";
import { useConfirmOnPage } from "../../lib/useConfirmOnPage";
import { useVideoConversionsAdmin } from "../../lib/useVideoConversions";
import { useReplaceVideoAdmin } from "../../lib/useVideosAdmin";
import { CodeBlock } from "../../ui/CodeBlock";
import { FileInput } from "../../ui/FileInput";
import {
  Field,
  FormSection,
  SAVE_FAILED_FALLBACK,
  SaveBar,
  SaveState,
  useFocusFirstInvalid,
} from "../../ui/templates/Form";
import { useToast } from "../../ui/ToastProvider";
import { replacementFilesError } from "./mediaRules";

const FFMPEG_COMMAND =
  'ffmpeg -i input.mp4 -map 0:v:0 -map "0:a:0?" -c:v libx264 -preset fast -crf 28 -maxrate 2M -bufsize 4M -vf scale=-2:720 -c:a aac -b:a 128k -f hls -hls_time 6 -hls_list_size 0 -hls_flags independent_segments -master_pl_name playlist.m3u8 -profile:v high -pix_fmt yuv420p output.m3u8';

const STATE_TEXT = {
  [SaveState.Saving]: "Replacing…",
  [SaveState.Saved]: "Replaced",
  [SaveState.Failed]: "Couldn't replace",
};

type Replaced = { videoId: number; filename: string };

export function ReplaceVideoSection({ videoId, filename }: Replaced) {
  const { success } = useToast();
  const confirm = useConfirmOnPage();
  const converting = useVideoConversionsAdmin().data?.conversions.some(
    (conversion) =>
      conversion.videoId === videoId && conversion.status === "processing",
  );
  return (
    <VideoUploadOptions
      convert={
        <FormSection
          title="Replace with a new video"
          description="Everyone who plays this video gets the new one once it's ready. The current one plays until then."
        >
          <VideoUploadForm
            videoId={videoId}
            submitLabel="Upload and replace"
            confirmUpload={(file) =>
              confirm({
                title: `Replace “${filename}”?`,
                message: `Once “${file.name}” is converted, it plays everywhere video ${videoId} is used, including past responses.`,
                confirmLabel: "Upload and replace",
              })
            }
            blockedReason={
              converting
                ? "A new version is converting. You can replace it again once that one is ready."
                : null
            }
            target={() => null}
            onReady={() => success("Video replaced", filename)}
          />
        </FormSection>
      }
      manual={<ReplaceWithFiles videoId={videoId} filename={filename} />}
    />
  );
}

function ReplaceWithFiles({ videoId, filename }: Replaced) {
  const { success } = useToast();
  const confirm = useConfirmOnPage();
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<{ files?: string }>({});
  const { formRef, focusFirstInvalid } = useFocusFirstInvalid();

  const replacement = useReplaceVideoAdmin({
    videoId,
    onSuccess: () => {
      success("Video content replaced", filename);
      setFiles([]);
    },
    onError: (error) => console.error("Failed to replace video", error),
  });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = replacementFilesError(files);
    if (problem) {
      setErrors({ files: problem });
      focusFirstInvalid();
      return;
    }
    const confirmed = await confirm({
      title: `Replace the content of “${filename}”?`,
      message: `Everyone who plays video ${videoId} gets the ${countOf(files.length, "file")} you chose. Its current files are deleted and can't be restored.`,
      confirmLabel: "Replace content",
      destructive: true,
    });
    if (!confirmed) return;
    replacement.mutate(files);
  };

  const state = replacement.isPending
    ? SaveState.Saving
    : replacement.isError
      ? SaveState.Failed
      : replacement.isSuccess
        ? SaveState.Saved
        : SaveState.Clean;

  return (
    <form ref={formRef} onSubmit={(event) => void submit(event)} noValidate>
      <FormSection
        title="Replace video content"
        description="Swap this video's playlist and segments for files you processed yourself."
        footer={
          <SaveBar
            state={state}
            saveLabel="Replace video content"
            stateText={STATE_TEXT}
            error={
              replacement.isError
                ? thrownRefusalMessage({
                    error: replacement.error,
                    fallback: SAVE_FAILED_FALLBACK,
                    sessionExpired: uploadSessionExpiredMessage,
                  })
                : null
            }
          />
        }
      >
        <div className="flex flex-col gap-1.5">
          <p>Process the video with a command like:</p>
          <CodeBlock>{FFMPEG_COMMAND}</CodeBlock>
        </div>
        <Field
          label="Replacement files"
          help={
            files.length > 0
              ? `${countOf(files.length, "file")} selected`
              : "The .m3u8 playlist with its .ts segments and any .vtt files."
          }
          error={errors.files}
        >
          {(control) => (
            <FileInput
              {...control}
              multiple
              accept=".m3u8,.ts,.vtt"
              value={files}
              onChange={(chosen) => {
                setFiles(chosen);
                setErrors({});
                replacement.reset();
              }}
            />
          )}
        </Field>
      </FormSection>
    </form>
  );
}

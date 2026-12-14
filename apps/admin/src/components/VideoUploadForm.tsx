import { R, type Result } from "@alliance/common/result";
import {
  captionsProblem,
  captionsSizeProblem,
  extensionIn,
  VIDEO_CAPTIONS_EXTENSIONS,
  VIDEO_SOURCE_EXTENSIONS,
  VIDEO_SOURCE_MAX_MINUTES,
  VIDEO_SOURCE_TYPE_PROBLEM,
  VideoCaptions,
  videoSourceSizeProblem,
} from "@alliance/common/video-conversion";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { adminRefusalMessage, rowRefusalMessage } from "../lib/adminRefusal";
import {
  invalidateConvertedVideo,
  useRetryVideoConversionAdmin,
  useUploadVideoAdmin,
  useVideoConversionAdmin,
} from "../lib/useVideoConversions";
import Button, { ButtonVariant } from "../ui/Button";
import { FileInput } from "../ui/FileInput";
import {
  Field,
  RadioGroupField,
  useFocusFirstInvalid,
} from "../ui/templates/Form";
import { useToast } from "../ui/ToastProvider";
import UploadingWithCancel from "../ui/UploadingWithCancel";

const CAPTION_CHOICES = [
  {
    value: VideoCaptions.Attached,
    label: "Add a caption file",
    help: "An .srt or .vtt file in English.",
  },
  {
    value: VideoCaptions.InPicture,
    label: "Captions are already in the picture",
  },
  {
    value: VideoCaptions.NotNeeded,
    label: "This video doesn't need captions",
    help: "Only if it has no speech or other meaningful sound.",
  },
];

const UPLOAD_FAILED = "The upload didn't finish. Try again.";
const START_FAILED = "The conversion didn't start. Try again.";
const CHECK_FAILED = "Couldn't check on the conversion.";

type Problems = { file?: string; captions?: string; captionsFile?: string };

export type ConvertedVideo = { id: number; key: string };

/**
 * Uploads a video and follows its conversion. `onReady` gets the video once
 * it plays; if this form is gone by then, the video is in the library.
 */
export function VideoUploadForm<Target>({
  videoId,
  submitLabel,
  confirmUpload,
  blockedReason = null,
  target,
  onReady,
}: {
  /**
   * The video to replace, on the page whose `VideoConversionNotices` show its
   * failed conversions.
   */
  videoId?: number;
  submitLabel: string;
  confirmUpload?: (file: File) => Promise<boolean>;
  /** Why nothing can be uploaded now, unless this form's own video is why. */
  blockedReason?: string | null;
  /** What the video is for, read when the upload is asked for. */
  target: () => Target;
  onReady: (video: ConvertedVideo, target: Target) => void;
}) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [files, setFiles] = useState<File[]>([]);
  const [captions, setCaptions] = useState<VideoCaptions | null>(null);
  const [captionsFiles, setCaptionsFiles] = useState<File[]>([]);
  const [problems, setProblems] = useState<Problems>({});
  const [progress, setProgress] = useState(0);
  /** The conversion of the file last stored, and what it was for. */
  const [stored, setStored] = useState<{ id: number; target: Target } | null>(
    null,
  );
  const abort = useRef<AbortController | null>(null);
  const submitting = useRef(false);

  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // A block editor can sit inside the page's own form, so this is a div.
  const { formRef, focusFirstInvalid } = useFocusFirstInvalid<HTMLDivElement>();
  const upload = useUploadVideoAdmin({
    onError: (error, { file, signal }) => {
      if (signal.aborted) return;
      console.error("Failed to upload a video", error);
      if (!mounted.current) {
        toast.error(rowRefusalMessage(error, `Couldn't upload “${file.name}”`));
      }
    },
  });
  const retry = useRetryVideoConversionAdmin();
  const status = useVideoConversionAdmin(
    upload.isPending ? null : (stored?.id ?? null),
  );
  const conversion = status.data;

  const readyVideoId = conversion?.videoId ?? null;
  const readyKey = conversion?.videoKey ?? null;
  const latestOnReady = useRef(onReady);
  latestOnReady.current = onReady;
  useEffect(() => {
    if (stored === null || readyVideoId === null || readyKey === null) return;
    setStored(null);
    void invalidateConvertedVideo(queryClient, readyVideoId);
    latestOnReady.current({ id: readyVideoId, key: readyKey }, stored.target);
  }, [queryClient, readyKey, readyVideoId, stored]);

  const submit = async () => {
    // The button isn't busy until the upload starts, after the awaits below.
    if (submitting.current) return;
    submitting.current = true;
    try {
      await startUpload();
    } finally {
      submitting.current = false;
    }
  };

  const startUpload = async () => {
    const uploadedFor = target();
    const [file] = files;
    const captionsFile =
      captions === VideoCaptions.Attached
        ? await readCaptions(captionsFiles[0])
        : null;
    const found: Problems = {
      file: sourceProblem(file),
      captions: captions === null ? "Choose one" : undefined,
      captionsFile: captionsFile?.ok === false ? captionsFile.error : undefined,
    };
    setProblems(found);
    if (!file || captions === null || Object.values(found).some(Boolean)) {
      focusFirstInvalid();
      return;
    }
    if (confirmUpload && !(await confirmUpload(file))) return;

    setProgress(0);
    setStored(null);
    retry.reset();
    const controller = new AbortController();
    abort.current = controller;
    upload.mutate(
      {
        file,
        request: {
          captions,
          videoId,
          ...(captionsFile?.ok && {
            captionsFilename: captionsFile.value.name,
            captionsText: captionsFile.value.text,
          }),
        },
        onProgress: setProgress,
        onStored: (id) => {
          abort.current = null;
          setStored({ id, target: uploadedFor });
        },
        signal: controller.signal,
      },
      {
        onSuccess: () => {
          setFiles([]);
          setCaptionsFiles([]);
          setCaptions(null);
        },
        onError: () => {
          if (controller.signal.aborted) upload.reset();
        },
      },
    );
  };

  const sending = upload.isPending && stored === null;
  const starting = (upload.isPending && stored !== null) || retry.isPending;
  const converting = conversion?.status === "processing" && !status.isError;
  const busy = sending || starting || converting;
  const blocked = busy ? null : blockedReason;

  const retryStart = () => {
    if (stored === null) return;
    retry.mutate(stored.id, { onSuccess: () => upload.reset() });
  };

  return (
    <div ref={formRef} className="flex flex-col gap-4">
      <Field
        label="Video"
        help={`An .mp4 or .mov file, up to 1 GB and ${VIDEO_SOURCE_MAX_MINUTES} minutes.`}
        error={problems.file}
      >
        {(control) => (
          <FileInput
            {...control}
            accept={VIDEO_SOURCE_EXTENSIONS.join(",")}
            value={files}
            disabled={busy}
            onChange={(chosen) => {
              setFiles(chosen);
              setProblems((current) => ({ ...current, file: undefined }));
              setStored(null);
              upload.reset();
              retry.reset();
            }}
          />
        )}
      </Field>
      <RadioGroupField
        label="Captions"
        error={problems.captions}
        disabled={busy}
        choices={CAPTION_CHOICES}
        value={captions}
        onChange={(choice) => {
          setCaptions(choice);
          setProblems((current) => ({ file: current.file }));
        }}
      />
      {captions === VideoCaptions.Attached && (
        <Field label="Caption file" error={problems.captionsFile}>
          {(control) => (
            <FileInput
              {...control}
              accept={VIDEO_CAPTIONS_EXTENSIONS.join(",")}
              value={captionsFiles}
              disabled={busy}
              onChange={(chosen) => {
                setCaptionsFiles(chosen);
                setProblems((current) => ({
                  ...current,
                  captionsFile: undefined,
                }));
              }}
            />
          )}
        </Field>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant={ButtonVariant.Default}
          busy={busy}
          disabled={blocked !== null}
          onClick={() => void submit()}
        >
          {submitLabel}
        </Button>
        {sending && (
          <UploadingWithCancel
            label={`Uploading… ${Math.floor(progress * 100)}%`}
            cancelLabel="Cancel the upload"
            onCancel={() => abort.current?.abort()}
            className="text-caption text-fg-muted tabular-nums"
          />
        )}
      </div>
      <p role="status" className="text-caption text-fg-muted empty:hidden">
        {sending && "Keep this page open until the upload finishes."}
        {starting && "Checking the file…"}
        {converting &&
          !starting &&
          "Converting. This usually takes a few minutes, and carries on if you leave."}
        {blocked}
      </p>
      {upload.isError && stored === null && (
        <p role="alert" className="text-danger">
          {adminRefusalMessage(upload.error, UPLOAD_FAILED)}
        </p>
      )}
      {upload.isError && stored !== null && (
        <Failure busy={retry.isPending} onRetry={retryStart}>
          {adminRefusalMessage(retry.error ?? upload.error, START_FAILED)}
        </Failure>
      )}
      {status.isError && !upload.isError && (
        <Failure busy={status.isFetching} onRetry={() => void status.refetch()}>
          {adminRefusalMessage(status.error, CHECK_FAILED)}
        </Failure>
      )}
      {conversion?.status === "failed" &&
        !status.isError &&
        videoId === undefined && (
          <Failure busy={retry.isPending} onRetry={retryStart}>
            {retry.isError
              ? adminRefusalMessage(retry.error, START_FAILED)
              : conversion.failureReason}
          </Failure>
        )}
    </div>
  );
}

function Failure({
  busy,
  onRetry,
  children,
}: {
  busy: boolean;
  onRetry: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role="alert" className="text-danger">
        {children}
      </p>
      <Button size="small" busy={busy} onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function sourceProblem(file: File | undefined): string | undefined {
  if (!file || !extensionIn(file.name, VIDEO_SOURCE_EXTENSIONS)) {
    return VIDEO_SOURCE_TYPE_PROBLEM;
  }
  return videoSourceSizeProblem(file.size) ?? undefined;
}

async function readCaptions(
  file: File | undefined,
): Promise<Result<{ name: string; text: string }, string>> {
  if (!file || !extensionIn(file.name, VIDEO_CAPTIONS_EXTENSIONS)) {
    return R.failure("Choose an .srt or .vtt file");
  }
  const tooLarge = captionsSizeProblem(file.size);
  if (tooLarge) return R.failure(tooLarge);
  const text = await R.fromPromise(file.text());
  if (!text.ok) return R.failure("Couldn't read this file. Choose it again");
  const problem = captionsProblem(text.value);
  return problem
    ? R.failure(problem)
    : R.success({ name: file.name, text: text.value });
}

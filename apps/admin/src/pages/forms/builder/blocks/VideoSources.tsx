import type { VideoBlock } from "@alliance/common/forms/display-blocks";
import { useId } from "react";
import { VideoUploadForm } from "../../../../components/VideoUploadForm";
import { VideoUploadOptions } from "../../../../components/VideoUploadOptions";
import { formatDate } from "../../../../lib/formatDate";
import { useVideosAdmin } from "../../../../lib/useVideosAdmin";
import { Combobox } from "../../../../ui/Combobox";
import { Field } from "../../../../ui/templates/Form";
import { forgetLanded, useLandVideo, type VideoTarget } from "./useLandVideo";
import { VideoFilesField } from "./VideoFilesField";

/**
 * Every way to set a video block's video. Each writes only a video that
 * already plays.
 */
export function VideoSources({
  block,
  onUpdate,
  ...landing
}: {
  block: Pick<VideoBlock, "id" | "src" | "videoId">;
  onUpdate: (video: Pick<VideoBlock, "src" | "videoId">) => void;
} & Parameters<typeof useLandVideo>[0]) {
  const videos = useVideosAdmin();
  const landVideo = useLandVideo(landing);
  const editorId = useId();
  const target = (): VideoTarget => ({
    blockId: block.id ?? editorId,
    userId: landing.activeUserId,
    src: block.src,
    videoId: block.videoId,
    at: performance.now(),
  });
  return (
    <>
      <Field
        label="Video from the library"
        help="Any video uploaded before, here or in another form."
      >
        {(control) => (
          <Combobox
            {...control}
            options={(videos.data ?? []).map((video) => ({
              value: video.id,
              label: video.originalFilename,
              detail: `Video ${video.id}, ${formatDate(video.dateCreated)}`,
            }))}
            value={block.videoId ?? null}
            onChange={(id) => {
              const video = videos.data?.find((each) => each.id === id);
              if (!video) return;
              forgetLanded(target());
              onUpdate({ src: video.key, videoId: video.id });
            }}
            placeholder="Choose a video"
            loading={videos.isPending}
            loadError={videos.isLoadingError ? "Couldn't load videos" : null}
          />
        )}
      </Field>
      <VideoUploadOptions
        convert={
          <>
            <VideoUploadForm
              submitLabel="Upload video"
              target={target}
              onReady={(video, uploadedFor) =>
                landVideo(uploadedFor, { src: video.key, videoId: video.id })
              }
            />
            <p className="text-caption text-fg-muted">
              The video joins this block once it&apos;s converted. If you leave
              before then, choose it from the library.
            </p>
          </>
        }
        manual={
          <VideoFilesField
            target={target}
            onUploaded={(video, uploadedFor) => landVideo(uploadedFor, video)}
          />
        }
      />
    </>
  );
}

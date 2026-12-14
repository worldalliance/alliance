import type { VideoBlock } from "@alliance/common/forms/display-blocks";
import { Link, href } from "react-router";
import { VideoPosterStatus } from "../../../../components/VideoPosterStatus";
import { linkClass } from "../../../../ui/styles";
import { BlockPreview } from "./BlockPreview";
import { BlockTextField } from "./BlockTextField";
import { DisplayBlockWrapper } from "./DisplayBlockWrapper";
import type { BaseDisplayBlockProps } from "./types";
import { VideoSources } from "./VideoSources";

export function EditableVideoBlock({
  block,
  onUpdate,
  updateCurrent,
  previousFields,
  laterFields,
}: BaseDisplayBlockProps<VideoBlock>) {
  return (
    <DisplayBlockWrapper
      block={block}
      onUpdate={onUpdate}
      updateCurrent={updateCurrent}
      previousFields={previousFields}
      laterFields={laterFields}
    >
      {({
        block: activeBlock,
        onUpdate: handleUpdate,
        activeUserId,
        targetLabel,
        updateFor,
      }) => (
        <div className="flex flex-col gap-4">
          <VideoSources
            block={activeBlock}
            onUpdate={handleUpdate}
            activeUserId={activeUserId ?? null}
            targetLabel={targetLabel}
            updateFor={updateFor}
          />
          {activeBlock.videoId !== undefined && (
            <VideoPosterStatus videoId={activeBlock.videoId} />
          )}
          {activeBlock.videoId && (
            <Link
              to={href(`/content/media/videos/:videoId`, {
                videoId: activeBlock.videoId.toString(),
              })}
              className={`${linkClass} self-start`}
            >
              Manage video file
            </Link>
          )}
          <BlockTextField
            label="Caption"
            mark="optional"
            value={activeBlock.caption ?? ""}
            onChange={(caption) => handleUpdate({ caption })}
            placeholder="Add an optional caption"
          />
          {activeBlock.src && <BlockPreview block={activeBlock} />}
        </div>
      )}
    </DisplayBlockWrapper>
  );
}

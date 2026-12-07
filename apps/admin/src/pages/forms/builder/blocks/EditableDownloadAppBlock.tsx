import type { DownloadAppBlock } from "@alliance/common/forms/display-blocks";
import { InspectorGroup } from "../kit/InspectorGroup";
import { BlockPreview } from "./BlockPreview";
import { DisplayBlockWrapper } from "./DisplayBlockWrapper";
import type { BaseDisplayBlockProps } from "./types";

export function EditableDownloadAppBlock(
  props: BaseDisplayBlockProps<DownloadAppBlock>,
) {
  return (
    <DisplayBlockWrapper {...props}>
      {({ block }) => (
        <InspectorGroup>
          <p className="text-caption text-fg-muted">
            Shows on the web only. The app leaves out this block, and its whole
            page unless a question on the page shows. Older app versions ask
            members to update first.
          </p>
          <BlockPreview block={block} />
        </InspectorGroup>
      )}
    </DisplayBlockWrapper>
  );
}

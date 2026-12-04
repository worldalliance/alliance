import type {
  DisplayBlock,
  DisplayKind,
} from "@alliance/common/forms/display-blocks";
import { EditableAccordionBlock } from "./EditableAccordionBlock";
import { EditableDownloadAppBlock } from "./EditableDownloadAppBlock";
import { EditablePreviousAnswerBlock } from "./EditablePreviousAnswerBlock";
import { EditableUserLocationBlock } from "./EditableUserLocationBlock";
import { NESTED_BLOCK_EDITORS } from "./nestedBlockEditors";
import type { BaseDisplayBlockProps, BlockEditor, BlockOfKind } from "./types";

const BLOCK_EDITORS: { [K in DisplayKind]: BlockEditor<K> } = {
  ...NESTED_BLOCK_EDITORS,
  previousAnswer: EditablePreviousAnswerBlock,
  userLocation: EditableUserLocationBlock,
  accordion: EditableAccordionBlock,
  downloadApp: EditableDownloadAppBlock,
};

function renderEditorOfKind<K extends DisplayKind>(
  kind: K,
  props: BaseDisplayBlockProps<BlockOfKind[K]>,
) {
  const Editor: BlockEditor<K> | undefined = BLOCK_EDITORS[kind];
  if (!Editor) throw new Error(`no editor for block kind ${kind}`);
  return <Editor {...props} />;
}

export function renderBlockEditor(props: BaseDisplayBlockProps<DisplayBlock>) {
  return renderEditorOfKind(props.block.kind, props);
}

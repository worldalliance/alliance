import { adminRefusalMessage } from "../../lib/adminRefusal";
import { useKoraConversationPreview } from "../../lib/useKoraBatchesAdmin";
import Modal, { ModalHeader, ModalTitle } from "../../ui/Modal";
import { ErrorState, LOAD_FAILED_FALLBACK } from "../../ui/templates/States";
import { KoraReviewPreview } from "./KoraReviewPreview";

export function ConversationPreviewDialog({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const preview = useKoraConversationPreview(id);
  return (
    <Modal
      onClose={onClose}
      panelClassName="h-dialog max-w-6xl overflow-hidden"
    >
      <ModalHeader>
        <ModalTitle>Preview: {id}</ModalTitle>
        <p className="text-fg-muted">
          This is what reviewers see. Nothing you do here is saved.
        </p>
      </ModalHeader>
      {preview.isPending && (
        <p role="status" className="p-card text-fg-muted">
          Loading the conversation…
        </p>
      )}
      {preview.isError && (
        <div className="p-card">
          <ErrorState
            title="Couldn't load the conversation"
            reason={adminRefusalMessage(preview.error, LOAD_FAILED_FALLBACK)}
            onRetry={() => void preview.refetch()}
            retrying={preview.isFetching}
          />
        </div>
      )}
      <KoraReviewPreview
        preview={preview.data}
        batchId={`preview-${id}`}
        className={preview.isError ? "hidden" : "overflow-y-auto"}
      />
    </Modal>
  );
}

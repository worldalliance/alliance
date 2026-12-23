import type { CommunityDto } from "@alliance/shared/client";
import Modal, {
  ModalAlign,
  ModalBody,
  ModalHeader,
  ModalTitle,
} from "@alliance/sharedweb/ui/Modal";
import CommunityCreateForm from "./CommunityCreateForm";

const CreateGroupModal = ({
  name,
  onClose,
  onCreated,
}: {
  name: string | undefined;
  onClose: () => void;
  onCreated: (community: CommunityDto) => void;
}) => (
  <Modal
    onClose={onClose}
    align={ModalAlign.BottomSheetOnMobile}
    panelClassName="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden"
  >
    <ModalHeader className="shrink-0">
      <ModalTitle className="text-lg font-semibold text-zinc-900">
        Create group
      </ModalTitle>
    </ModalHeader>
    <ModalBody className="flex-1 overflow-y-auto">
      <CommunityCreateForm
        name={name}
        onCancel={onClose}
        onSuccess={onCreated}
      />
    </ModalBody>
  </Modal>
);

export default CreateGroupModal;

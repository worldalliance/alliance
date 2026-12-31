import { errorMessage } from "@alliance/common/errorMessage";
import type { ProfileDto } from "@alliance/shared/client";
import { useCommunityInvites } from "@alliance/shared/lib/useCommunityInvites";
import BaseButton, {
  BaseButtonVariant,
} from "@alliance/sharedweb/ui/BaseButton";
import Modal, {
  ModalActions,
  ModalAlign,
  ModalBody,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@alliance/sharedweb/ui/Modal";
import UserSelect, {
  type UserSelectUser,
  useSelectableUsers,
} from "@alliance/sharedweb/ui/UserSelect";
import { useMemo, useState } from "react";

const InviteCurrentMemberModal = ({
  communityId,
  existingMembers,
  onClose,
}: {
  communityId: number;
  existingMembers: ProfileDto[];
  onClose: () => void;
}) => {
  const { invites, createInvite } = useCommunityInvites(communityId);
  const { users, isLoading, isLoadingError } = useSelectableUsers();
  const [selectedUser, setSelectedUser] = useState<UserSelectUser | null>(null);
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectableUsers = useMemo(() => {
    const unavailable = new Set([
      ...existingMembers.map((member) => member.id),
      ...invites
        .filter((invite) => invite.status === "invitee_pending")
        .map((invite) => invite.invitedUser?.id),
    ]);
    return users.filter((user) => !unavailable.has(user.id));
  }, [users, existingMembers, invites]);

  const handleInvite = async () => {
    if (!selectedUser) return;
    setInviting(true);
    try {
      await createInvite(selectedUser.id);
      onClose();
    } catch (cause) {
      setError(
        errorMessage({ error: cause, fallback: "Failed to invite user" }),
      );
      setInviting(false);
    }
  };

  return (
    <Modal
      onClose={onClose}
      align={ModalAlign.BottomSheetOnMobile}
      panelClassName="flex max-h-[90vh] w-full max-w-lg flex-col"
    >
      <ModalHeader>
        <ModalTitle className="text-lg font-semibold text-zinc-900">
          Invite a current member
        </ModalTitle>
      </ModalHeader>
      <ModalBody className="flex flex-col gap-y-4">
        <p className="text-zinc-600">
          They&rsquo;re already in the Alliance, so they get a notification
          asking them to join this group.
        </p>
        <UserSelect
          users={selectableUsers}
          selectedUserIds={selectedUser ? [selectedUser.id] : []}
          onChange={(userIds) =>
            setSelectedUser(
              selectableUsers.find((user) => user.id === userIds[0]) ?? null,
            )
          }
          loading={isLoading}
          loadFailed={isLoadingError}
          label={null}
          single
        />
        {error && (
          <p role="alert" className="text-sm text-red-600">
            {error}
          </p>
        )}
      </ModalBody>
      <ModalFooter>
        <ModalActions>
          <BaseButton variant={BaseButtonVariant.White} onClick={onClose}>
            Cancel
          </BaseButton>
          <BaseButton
            variant={BaseButtonVariant.Black}
            disabled={inviting || !selectedUser}
            onClick={() => void handleInvite()}
          >
            {inviting ? "Sending..." : "Send invite"}
          </BaseButton>
        </ModalActions>
      </ModalFooter>
    </Modal>
  );
};

export default InviteCurrentMemberModal;

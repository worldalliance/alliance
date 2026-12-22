import {
  deleteInviteConfirmation,
  inviteBuckets,
} from "@alliance/shared/lib/copy";
import {
  bucketCommunityInvitesByActionability,
  bucketOnetimeInvitesByActionability,
} from "@alliance/shared/lib/inviteUtils";
import { useCommunityInvites } from "@alliance/shared/lib/useCommunityInvites";
import { useCommunityOnetimeInvites } from "@alliance/shared/lib/useCommunityOnetimeInvites";
import List from "@alliance/sharedweb/ui/List";
import { ToastPlacement, useToast } from "@alliance/sharedweb/ui/ToastProvider";
import { milliseconds } from "date-fns";
import { useCallback, useMemo, useRef, useState } from "react";
import { useAuth } from "../lib/AuthContext";
import { useCopyInviteLink } from "../lib/useCopyInviteLink";
import CommunityInviteListItem from "./CommunityInviteListItem";
import OnetimeInviteListItem from "./OnetimeInviteListItem";

/** What a group's leaders have to act on or wait for; nothing when there's none. */
const CommunityPendingInvites = ({ communityId }: { communityId: number }) => {
  const { user } = useAuth();

  const {
    invites: onetimeInvites,
    isError: onetimeInvitesError,
    approveInvite,
    rejectInvite,
    deleteInvite,
  } = useCommunityOnetimeInvites(communityId);
  const {
    invites: communityInvites,
    didFail: communityInvitesDidFail,
    deleteInvite: deleteCommunityInvite,
  } = useCommunityInvites(communityId);
  const [deletingCommunityInviteIds, setDeletingCommunityInviteIds] = useState<
    ReadonlySet<number>
  >(new Set());
  const [copiedInviteId, setCopiedInviteId] = useState<number | null>(null);
  const copiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { error: errorToast, confirm } = useToast();

  const leaderCommunityIds = useMemo(() => {
    return new Set([communityId]);
  }, [communityId]);

  const {
    actionable: onetimeActionable,
    unverifiableActionable: onetimeUnverifiableActionable,
    waitingForResponse: onetimeWaitingForResponse,
  } = useMemo(
    () =>
      bucketOnetimeInvitesByActionability({
        invites: onetimeInvites,
        leaderCommunityIds,
        userId: user?.id,
      }),
    [onetimeInvites, leaderCommunityIds, user?.id],
  );

  const {
    actionable: communityActionable,
    waitingForResponse: communityWaitingForResponse,
  } = useMemo(
    () =>
      bucketCommunityInvitesByActionability({
        invites: communityInvites,
        userId: user?.id,
      }),
    [communityInvites, user?.id],
  );

  const copyInviteLink = useCopyInviteLink();

  const handleCopied = useCallback((inviteId: number) => {
    if (copiedTimeoutRef.current) {
      clearTimeout(copiedTimeoutRef.current);
    }
    setCopiedInviteId(inviteId);
    copiedTimeoutRef.current = setTimeout(
      () => {
        setCopiedInviteId(null);
        copiedTimeoutRef.current = null;
      },
      milliseconds({ seconds: 2 }),
    );
  }, []);

  const onApproveOnetimeInvite = (inviteId: number) => {
    approveInvite(inviteId).catch(() => {
      errorToast("Failed to approve invite");
    });
  };

  const onRejectOnetimeInvite = (inviteId: number) => {
    rejectInvite(inviteId).catch(() => {
      errorToast("Failed to reject invite");
    });
  };

  const handleDeleteInvite = (
    inviteId: number,
    event: React.MouseEvent<HTMLElement>,
  ) => {
    void (async () => {
      const ok = await confirm({
        message: deleteInviteConfirmation.message,
        confirmLabel: deleteInviteConfirmation.confirmLabel,
        cancelLabel: deleteInviteConfirmation.cancelLabel,
        anchorEl: event.currentTarget,
        placement: ToastPlacement.TopLeft,
      });
      if (!ok) {
        return;
      }

      deleteInvite(inviteId).catch(() => {
        errorToast("Failed to delete invite");
      });
    })();
  };

  const handleDeleteCommunityInvite = (inviteId: number) => {
    setDeletingCommunityInviteIds((prev) => new Set(prev).add(inviteId));
    deleteCommunityInvite(inviteId)
      .catch(() => {
        errorToast("Failed to delete invite");
      })
      .finally(() => {
        setDeletingCommunityInviteIds((prev) => {
          const next = new Set(prev);
          next.delete(inviteId);
          return next;
        });
      });
  };

  return (
    <>
      {onetimeInvitesError && (
        <p className="text-red-500 text-sm">
          Failed to load new member invites
        </p>
      )}
      {communityInvitesDidFail && (
        <p className="text-red-500 text-sm">
          Failed to load existing member invites
        </p>
      )}
      {onetimeActionable.length > 0 && (
        <div className="flex flex-col gap-y-2">
          <p className="font-semibold text-xl">
            {inviteBuckets.actionable.title}
          </p>
          <List>
            {onetimeActionable.map((request) => (
              <OnetimeInviteListItem
                key={request.id}
                invite={request}
                selfInvited={!!(user && user.id === request.invitingUser?.id)}
                onApprove={onApproveOnetimeInvite}
                onReject={onRejectOnetimeInvite}
              />
            ))}
          </List>
        </div>
      )}

      {communityActionable.length > 0 && (
        <div className="flex flex-col gap-y-2">
          <p className="font-semibold text-xl">
            {inviteBuckets.actionable.title}
          </p>
          <List>
            {communityActionable.map((invite) => (
              <CommunityInviteListItem
                key={invite.id}
                invite={invite}
                selfInvited={!!(user && user.id === invite.invitingUser?.id)}
                deleting={deletingCommunityInviteIds.has(invite.id)}
                onDelete={handleDeleteCommunityInvite}
              />
            ))}
          </List>
        </div>
      )}

      {onetimeUnverifiableActionable.length > 0 && (
        <div className="flex flex-col gap-y-2">
          <div className="flex flex-col gap-y-1">
            <p className="font-semibold text-xl">
              {inviteBuckets.unverifiableActionable.title}
            </p>
            <p className="text-zinc-500">
              {inviteBuckets.unverifiableActionable.description}
            </p>
          </div>
          <List>
            {onetimeUnverifiableActionable.map((invite) => (
              <OnetimeInviteListItem
                key={invite.id}
                invite={invite}
                selfInvited={!!(user && user.id === invite.invitingUser?.id)}
                copied={copiedInviteId === invite.id}
                onDelete={handleDeleteInvite}
                onCopy={copyInviteLink}
                onCopied={handleCopied}
              />
            ))}
          </List>
        </div>
      )}

      {(onetimeWaitingForResponse.length > 0 ||
        communityWaitingForResponse.length > 0) && (
        <div className="flex flex-col gap-y-2">
          <div className="flex flex-col gap-y-1">
            <p className="font-semibold text-xl">
              {inviteBuckets.waitingForResponse.title}
            </p>
            <p className="text-zinc-500">
              {inviteBuckets.waitingForResponse.description}
            </p>
          </div>
          <List>
            {onetimeWaitingForResponse.map((request) => (
              <OnetimeInviteListItem
                key={request.id}
                invite={request}
                selfInvited={!!(user && user.id === request.invitingUser?.id)}
                onDelete={handleDeleteInvite}
              />
            ))}
            {communityWaitingForResponse.map((invite) => (
              <CommunityInviteListItem
                key={invite.id}
                invite={invite}
                selfInvited={!!(user && user.id === invite.invitingUser?.id)}
                deleting={deletingCommunityInviteIds.has(invite.id)}
                onDelete={handleDeleteCommunityInvite}
              />
            ))}
          </List>
        </div>
      )}
    </>
  );
};

export default CommunityPendingInvites;

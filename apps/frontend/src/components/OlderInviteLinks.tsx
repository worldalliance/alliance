import { formatInviteMessage } from "@alliance/common/inviteMessage";
import type { CommunityDto, UserDto } from "@alliance/shared/client";
import {
  deleteInviteConfirmation,
  inviteBuckets,
  inviteLinkCopy,
} from "@alliance/shared/lib/copy";
import { onetimeInviteSettings } from "@alliance/shared/lib/inviteSettings";
import { getOnetimeInviteSignupUrl } from "@alliance/shared/lib/inviteUrls";
import { bucketOnetimeInvitesByActionability } from "@alliance/shared/lib/inviteUtils";
import { useInviteMessageTemplate } from "@alliance/shared/lib/useInviteMessageTemplate";
import type { useOnetimeInvitesOverview } from "@alliance/shared/lib/useOnetimeInvitesOverview";
import type { useReusableInvites } from "@alliance/shared/lib/useReusableInvites";
import { getLeaderCommunityIds } from "@alliance/shared/lib/userUtils";
import { copyToClipboard } from "@alliance/sharedweb/lib/clipboard";
import { getInviteBaseUrl } from "@alliance/sharedweb/lib/config";
import { ToastPlacement, useToast } from "@alliance/sharedweb/ui/ToastProvider";
import { milliseconds } from "date-fns";
import { ChevronDown } from "lucide-react";
import type { MouseEvent, ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useCopyInviteLink } from "../lib/useCopyInviteLink";
import ExpandableList from "./ExpandableList";
import InviteSettingsModal, {
  type InviteSettingsTarget,
} from "./InviteSettingsModal";
import InviteShareLink from "./InviteShareLink";
import OnetimeInviteListItem from "./OnetimeInviteListItem";

const COPIED_FEEDBACK_MS = milliseconds({ seconds: 2 });

type OlderInviteLinksProps = {
  user: UserDto;
  onetimeInvites: ReturnType<typeof useOnetimeInvitesOverview>;
  reusableInvites: ReturnType<typeof useReusableInvites>;
  leaderCommunities: CommunityDto[];
};

const OlderInviteLinks = ({
  user,
  onetimeInvites,
  reusableInvites,
  leaderCommunities,
}: OlderInviteLinksProps) => {
  const { error: errorToast, confirm } = useToast();
  const { invites, isError, updateInvite, deleteInvite } = onetimeInvites;
  const { data: inviteMessageTemplate } = useInviteMessageTemplate({
    enabled: true,
  });
  const [settingsInviteId, setSettingsInviteId] = useState<number | null>(null);
  const [copiedInviteId, setCopiedInviteId] = useState<number | null>(null);
  const [messageCopiedInviteId, setMessageCopiedInviteId] = useState<
    number | null
  >(null);
  const copiedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyInviteLink = useCopyInviteLink();

  useEffect(() => {
    return () => {
      if (copiedTimeoutRef.current) clearTimeout(copiedTimeoutRef.current);
    };
  }, []);

  const { unverifiableActionable, waitingForResponse, settled } = useMemo(
    () =>
      bucketOnetimeInvitesByActionability({
        invites,
        leaderCommunityIds: getLeaderCommunityIds(user),
        userId: user.id,
      }),
    [invites, user],
  );

  const showCopied = useCallback(
    (params: { inviteId: number; message: boolean }) => {
      if (copiedTimeoutRef.current) clearTimeout(copiedTimeoutRef.current);
      setCopiedInviteId(params.message ? null : params.inviteId);
      setMessageCopiedInviteId(params.message ? params.inviteId : null);
      copiedTimeoutRef.current = setTimeout(() => {
        setCopiedInviteId(null);
        setMessageCopiedInviteId(null);
        copiedTimeoutRef.current = null;
      }, COPIED_FEEDBACK_MS);
    },
    [],
  );

  const copyMessageToClipboard = useCallback(
    async (code: string) => {
      if (!inviteMessageTemplate) {
        errorToast("The invitation message is not available yet.");
        return false;
      }
      const inviteLink = getOnetimeInviteSignupUrl(getInviteBaseUrl(), code);
      const copied = await copyToClipboard(
        formatInviteMessage(inviteMessageTemplate, inviteLink),
      );
      if (!copied) {
        errorToast("Could not copy the invitation message.");
      }
      return copied;
    },
    [errorToast, inviteMessageTemplate],
  );

  const handleDeleteInvite = useCallback(
    (inviteId: number, event: MouseEvent<HTMLElement>) => {
      void (async () => {
        const ok = await confirm({
          message: deleteInviteConfirmation.message,
          confirmLabel: deleteInviteConfirmation.confirmLabel,
          cancelLabel: deleteInviteConfirmation.cancelLabel,
          anchorEl: event.currentTarget,
          placement: ToastPlacement.TopLeft,
        });
        if (ok) await deleteInvite(inviteId).catch(() => {});
      })();
    },
    [confirm, deleteInvite],
  );

  const settingsInvite =
    invites.find((invite) => invite.id === settingsInviteId) ?? null;
  const settings =
    settingsInvite &&
    onetimeInviteSettings({
      invite: settingsInvite,
      baseUrl: getInviteBaseUrl(),
      updateInvite,
    });
  const settingsTarget: InviteSettingsTarget | null = settingsInvite &&
    settings && {
      ...settings,
      delete: {
        ...settings.delete,
        confirmMessage: deleteInviteConfirmation.message,
      },
      onDelete: () => deleteInvite(settingsInvite.id),
    };

  const hasOlderLinks =
    reusableInvites.links.length > 0 ||
    unverifiableActionable.length > 0 ||
    waitingForResponse.length > 0 ||
    settled.length > 0;
  if (!hasOlderLinks && !isError && !reusableInvites.isError) return null;

  const copyProps = (inviteId: number) => ({
    copied: copiedInviteId === inviteId,
    messageCopied: messageCopiedInviteId === inviteId,
    onCopy: copyInviteLink,
    onCopyMessage: copyMessageToClipboard,
    onCopied: (id: number) => showCopied({ inviteId: id, message: false }),
    onMessageCopied: (id: number) =>
      showCopied({ inviteId: id, message: true }),
  });

  return (
    <details className="group/older">
      <summary className="flex cursor-pointer list-none items-center justify-between py-2 text-lg font-medium text-zinc-700 [&::-webkit-details-marker]:hidden">
        {inviteLinkCopy.olderLinks}
        <ChevronDown
          size={20}
          className="text-zinc-500 transition-transform group-open/older:rotate-180"
        />
      </summary>
      <div className="flex flex-col gap-y-12 pt-4">
        <InviteShareLink
          reusableInvites={reusableInvites}
          leaderCommunities={leaderCommunities}
        />
        {isError && (
          <p className="text-red-500 text-sm">Failed to load invites</p>
        )}
        <InviteBucket
          title={inviteBuckets.unverifiableActionable.title}
          description={inviteBuckets.unverifiableActionable.description}
          count={unverifiableActionable.length}
        >
          {unverifiableActionable.map((invite) => (
            <OnetimeInviteListItem
              key={invite.id}
              invite={invite}
              showCommunityLabel={true}
              communityLabel={invite.community?.name}
              selfInvited={user.id === invite.invitingUser?.id}
              onDelete={handleDeleteInvite}
              onOpenSettings={
                user.id === invite.invitingUser?.id
                  ? setSettingsInviteId
                  : undefined
              }
              {...copyProps(invite.id)}
            />
          ))}
        </InviteBucket>
        <InviteBucket
          title={inviteBuckets.waitingForResponse.title}
          description={inviteBuckets.waitingForResponse.description}
          count={waitingForResponse.length}
        >
          {waitingForResponse.map((request) => (
            <OnetimeInviteListItem
              key={request.id}
              invite={request}
              showCommunityLabel={true}
              communityLabel={request.community?.name}
              selfInvited={user.id === request.invitingUser?.id}
              onDelete={(inviteId) =>
                void deleteInvite(inviteId).catch(() => {})
              }
            />
          ))}
        </InviteBucket>
        <InviteBucket
          title={inviteBuckets.settled.title}
          description={inviteBuckets.settled.description}
          count={settled.length}
        >
          {settled.map((invite) => (
            <OnetimeInviteListItem
              key={invite.id}
              invite={invite}
              showCommunityLabel={true}
              communityLabel={invite.community?.name}
              selfInvited={user.id === invite.invitingUser?.id}
              onDelete={handleDeleteInvite}
              {...copyProps(invite.id)}
            />
          ))}
        </InviteBucket>
      </div>
      {settingsTarget && (
        <InviteSettingsModal
          target={settingsTarget}
          leaderCommunities={leaderCommunities}
          onClose={() => setSettingsInviteId(null)}
        />
      )}
    </details>
  );
};

const InviteBucket = ({
  title,
  description,
  count,
  children,
}: {
  title: string;
  description: string;
  count: number;
  children: ReactNode[];
}) =>
  count > 0 && (
    <div className="flex flex-col gap-y-4">
      <div className="flex flex-col gap-y-1">
        <p className="font-semibold text-2xl">{title}</p>
        <p className="text-zinc-500">{description}</p>
      </div>
      <ExpandableList>{children}</ExpandableList>
    </div>
  );

export default OlderInviteLinks;

import type { CommunityDto } from "@alliance/shared/client";
import { inviteLinkCopy } from "@alliance/shared/lib/copy";
import { useCommunityInviteLink } from "@alliance/shared/lib/useInviteLink";
import { CardStyle } from "@alliance/shared/styles/card";
import { useMediaQuery } from "@alliance/sharedweb/lib/useMediaQuery";
import BaseButton, {
  BaseButtonSize,
  BaseButtonVariant,
} from "@alliance/sharedweb/ui/BaseButton";
import Card from "@alliance/sharedweb/ui/Card";
import { useState } from "react";
import CommunityPendingInvites from "./CommunityPendingInvites";
import GroupInviteCard from "./GroupInviteCard";
import InviteCurrentMemberModal from "./InviteCurrentMemberModal";
import { DESKTOP_QUERY } from "./InviteLinkParts";
import InviteShareCard from "./InviteShareCard";

/** Keyed by group where it's rendered, so one group's state never shows on another. */
const CommunityInvitesTab = ({
  community,
  amLeader,
  chatOpen,
}: {
  community: CommunityDto;
  amLeader: boolean;
  chatOpen: boolean;
}) => {
  const { link, closed } = useCommunityInviteLink(community.id);
  const [invitingMember, setInvitingMember] = useState(false);
  const desktop = useMediaQuery(DESKTOP_QUERY);

  return (
    <div className="flex flex-col gap-y-8 px-2 py-4 md:px-0">
      {closed ? (
        <Card style={CardStyle.WhiteBorder} className="p-6">
          <p className="text-zinc-600">{inviteLinkCopy.groupClosed}</p>
        </Card>
      ) : desktop ? (
        <GroupInviteCard
          link={link}
          chatOpen={chatOpen}
          onInviteMember={amLeader ? () => setInvitingMember(true) : undefined}
        />
      ) : (
        <InviteShareCard
          link={link}
          caption={inviteLinkCopy.groupCaption(community.name)}
        />
      )}
      {amLeader && (
        <>
          {(closed || !desktop) && (
            <BaseButton
              variant={BaseButtonVariant.Grey}
              size={BaseButtonSize.Small}
              onClick={() => setInvitingMember(true)}
              className="self-center"
            >
              Invite a current member
            </BaseButton>
          )}
          <CommunityPendingInvites communityId={community.id} />
        </>
      )}
      {invitingMember && (
        <InviteCurrentMemberModal
          communityId={community.id}
          existingMembers={community.users}
          onClose={() => setInvitingMember(false)}
        />
      )}
    </div>
  );
};

export default CommunityInvitesTab;

import type { CommunityDto } from "@alliance/shared/client";
import { isLedBy } from "@alliance/shared/lib/communityUtils";
import { acceptedInviteCountLabel } from "@alliance/shared/lib/inviteUtils";
import { useInviteLink } from "@alliance/shared/lib/useInviteLink";
import { useMyCommunities } from "@alliance/shared/lib/useMyCommunities";
import { useOnetimeInvitesOverview } from "@alliance/shared/lib/useOnetimeInvitesOverview";
import { useReusableInvites } from "@alliance/shared/lib/useReusableInvites";
import BaseButton, {
  BaseButtonSize,
  BaseButtonVariant,
} from "@alliance/sharedweb/ui/BaseButton";
import CenterLayout from "@alliance/sharedweb/ui/CenterLayout";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { Plus } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import AmbassadorInviteGoalCard from "../../components/AmbassadorInviteGoalCard";
import CreateGroupModal from "../../components/CreateGroupModal";
import InviteLinkCard from "../../components/InviteLinkCard";
import OlderInviteLinks from "../../components/OlderInviteLinks";
import { useAuth } from "../../lib/AuthContext";

const InvitesPage = () => {
  const { user } = useAuth();
  const inviteLink = useInviteLink(user?.referralCode ?? null);
  const onetimeInvites = useOnetimeInvitesOverview({ enabled: Boolean(user) });
  const reusableInvites = useReusableInvites({ enabled: Boolean(user) });
  const { communities } = useMyCommunities({});
  const [creatingGroup, setCreatingGroup] = useState(false);

  const leaderCommunities = useMemo(
    () =>
      user
        ? communities.filter((community) => isLedBy(community, user.id))
        : [],
    [communities, user],
  );

  const acceptedCount = acceptedInviteCountLabel({
    onetimeInvites: onetimeInvites.invites,
    onetimeInvitesError: onetimeInvites.isError,
    reusableLinks: reusableInvites.links,
    reusableLinksPending: reusableInvites.isPending,
    reusableLinksError: reusableInvites.isError,
    groupLinkSignupCount: inviteLink.inviteLink?.groupLinkSignupCount,
    groupLinksError: inviteLink.isError,
  });

  const { pickNewGroup } = inviteLink;
  const handleGroupCreated = useCallback(
    (community: CommunityDto) => {
      setCreatingGroup(false);
      pickNewGroup(community.id);
    },
    [pickNewGroup],
  );

  if (!user || onetimeInvites.isLoading) {
    return (
      <div className="flex min-h-[calc(100dvh-var(--navbar-top-bar-height))] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <CenterLayout>
      <div className="flex flex-col gap-y-8">
        <div className="flex flex-row items-end justify-between gap-4">
          <h1 className="text-title">Invites</h1>
          <BaseButton
            variant={BaseButtonVariant.Grey}
            size={BaseButtonSize.Small}
            iconLeft={Plus}
            onClick={() => setCreatingGroup(true)}
            className="shrink-0"
          >
            Create group
          </BaseButton>
        </div>

        <InviteLinkCard inviteLink={inviteLink} acceptedCount={acceptedCount} />

        {user.ambassador && <AmbassadorInviteGoalCard />}

        <OlderInviteLinks
          user={user}
          onetimeInvites={onetimeInvites}
          reusableInvites={reusableInvites}
          leaderCommunities={leaderCommunities}
        />
      </div>

      {creatingGroup && (
        <CreateGroupModal
          name={user.name}
          onClose={() => setCreatingGroup(false)}
          onCreated={handleGroupCreated}
        />
      )}
    </CenterLayout>
  );
};

export default InvitesPage;

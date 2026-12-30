import { useMemo } from "react";
import type { UserDto } from "../client";
import { isLedBy } from "./communityUtils";
import { acceptedInviteCountLabel } from "./inviteUtils";
import { useInviteLink } from "./useInviteLink";
import { useMyCommunities } from "./useMyCommunities";
import { useOnetimeInvitesOverview } from "./useOnetimeInvitesOverview";
import { useReusableInvites } from "./useReusableInvites";

/** The data both apps' Invites pages show, so web and mobile count alike. */
export function useInvitesPage(user: UserDto | undefined) {
  const inviteLink = useInviteLink(user?.referralCode ?? null);
  const onetimeInvites = useOnetimeInvitesOverview({ enabled: Boolean(user) });
  const reusableInvites = useReusableInvites({ enabled: Boolean(user) });
  const { communities } = useMyCommunities({});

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
    linkSignupCount: inviteLink.inviteLink?.linkSignupCount,
    linkSignupsError: inviteLink.isError,
  });

  return {
    inviteLink,
    onetimeInvites,
    reusableInvites,
    leaderCommunities,
    acceptedCount,
  };
}

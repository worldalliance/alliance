import { acceptsAutomatedMember } from "@alliance/common/community";
import {
  isCommunityLedBy,
  memberJoinedCommunityNotif,
} from "src/community/community.utils";
import { Community } from "src/community/entities/community.entity";
import { NotificationCategory } from "src/notifs/entities/notification.entity";
import {
  group,
  member,
  notifMessage,
  userDestination,
} from "src/notifs/notification-content";
import type { CreateNotifParams } from "src/notifs/notifs.service";
import { profileUrl } from "src/search/approutes";
import { ReferralSource, User } from "src/user/entities/user.entity";
import {
  personalLinkDestination,
  taskLinkDestination,
} from "src/user/invite-link-destination";
import { loadedUserCommunities } from "src/user/user.utils";

/** Community selection strategy per referral source. Extensible for new ReferralSource values. */
export const REFERRAL_COMMUNITY_SELECTORS: Record<
  ReferralSource,
  (referredBy: User) => Community | null
> = {
  /**
   * Also the strategy for an "any open group" invite link. Nobody led by the
   * referrer is involved, so this is a non-consensual placement into someone
   * else's group and both the opt-in flag and the cap apply.
   */
  [ReferralSource.OnetimeInvite](referredBy) {
    return (
      loadedUserCommunities(referredBy).find(
        (c) => acceptsAutomatedMember(c) && !isCommunityLedBy(c, referredBy.id),
      ) ?? null
    );
  },
  [ReferralSource.ReferralLink]: personalLinkDestination,
  [ReferralSource.ActionShareLink]: taskLinkDestination,
  [ReferralSource.ExternalShareLink]: taskLinkDestination,
  [ReferralSource.InviteShareLink]: personalLinkDestination,
  [ReferralSource.Campaign]: () => null,
  [ReferralSource.None]: () => null,
};

export function buildNotifForLeaderWithReferrer(
  user: User,
  community: Community,
  referredBy: User,
  setReferrerNotified: (value: boolean) => void,
): (params: { leader: User }) => CreateNotifParams {
  return ({ leader }) => {
    if (leader.id === referredBy.id) {
      setReferrerNotified(true);
      return memberJoinedCommunityNotif({
        leader,
        joiner: user,
        community,
        message: notifMessage`${member(user)} joined the Alliance and your group (${group(community)})`,
      });
    }
    return memberJoinedCommunityNotif({
      leader,
      joiner: user,
      community,
      message: notifMessage`${member(user)} (invited by ${member(referredBy)}) joined the Alliance and your group (${group(community)})`,
      associatedUsers: [user, referredBy],
    });
  };
}

export function newMemberReferredNotif(
  user: User,
  referredBy: User,
): CreateNotifParams {
  return {
    user: referredBy,
    category: NotificationCategory.NewMemberReferred,
    message: notifMessage`${member(user)} joined the Alliance`,
    destination: userDestination(user.id),
    webAppLocation: profileUrl(user.id),
    associatedUsers: [user],
  };
}

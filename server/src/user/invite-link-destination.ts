import { acceptsAutomatedMember, freeSlots } from "@alliance/common/community";
import { isCommunityLedBy } from "src/community/community.utils";
import type { Community } from "src/community/entities/community.entity";
import type { Relation } from "src/utils/Repository";
import type { User } from "./entities/user.entity";
import { loadedUserCommunities } from "./user.utils";

/**
 * Ordering only: prefer the roomiest group. An uncapped group sorts last
 * because its leader kept it private and closed to assignment, so it is the
 * least likely place they meant to grow.
 */
function headroomForOrdering(c: Community): number {
  if (c.maxCapacity === null) return -1;
  return freeSlots(c);
}

function byHeadroom(a: Community, b: Community): number {
  return headroomForOrdering(b) - headroomForOrdering(a);
}

/**
 * The groups a member's own link can place people in, in the order it tries
 * them. A group they lead comes first and is not capacity-gated: the leader
 * brought this person in themselves. A group they only belong to is placement
 * on its leaders' behalf, so its opt-in flag and cap apply.
 *
 * Needs the member's communities loaded with their users and leaders.
 */
export function inviteLinkCommunities(member: User): Relation<Community>[] {
  const communities = loadedUserCommunities(member);
  const led = communities.filter((c) => isCommunityLedBy(c, member.id));
  const joined = communities.filter(
    (c) => !isCommunityLedBy(c, member.id) && acceptsAutomatedMember(c),
  );
  return [...led.sort(byHeadroom), ...joined.sort(byHeadroom)];
}

/**
 * Where a member's link places the next person through it: the group they
 * picked while it can still take them, otherwise the first of
 * {@link inviteLinkCommunities}. Null queues the person for staff assignment.
 */
export function inviteLinkDestination(
  member: User,
): Relation<Community> | null {
  const options = inviteLinkCommunities(member);
  return (
    options.find((c) => c.id === member.inviteCommunityId) ?? options[0] ?? null
  );
}

import { Community } from "src/community/entities/community.entity";
import { User } from "./entities/user.entity";
import {
  inviteLinkCommunities,
  personalLinkDestination,
  taskLinkDestination,
} from "./invite-link-destination";

const MEMBER_ID = 1;
const OTHER_LEADER_ID = 2;

const person = (id: number) => Object.assign(new User(), { id });

function group(params: {
  id: number;
  ledByMember: boolean;
  maxCapacity: number | null;
  memberCount: number;
  allowMemberInvites?: boolean;
}): Community {
  const leader = person(params.ledByMember ? MEMBER_ID : OTHER_LEADER_ID);
  const others = Array.from({ length: params.memberCount }, (_, i) =>
    person(100 + params.id * 10 + i),
  );
  const users = params.ledByMember
    ? [leader, ...others]
    : [leader, person(MEMBER_ID), ...others];
  return Object.assign(new Community(), {
    id: params.id,
    leaders: [leader],
    users,
    maxCapacity: params.maxCapacity,
    allowMemberInvites: params.allowMemberInvites ?? true,
  });
}

function member(params: {
  communities: Community[];
  inviteCommunityId?: number | null;
}): User {
  return Object.assign(person(MEMBER_ID), {
    communities: params.communities,
    inviteCommunityId: params.inviteCommunityId ?? null,
  });
}

const ids = (communities: Community[]) => communities.map((c) => c.id);

describe("inviteLinkCommunities", () => {
  it("puts led groups first, each kind ordered by free seats", () => {
    const communities = [
      group({ id: 1, ledByMember: false, maxCapacity: 10, memberCount: 8 }),
      group({ id: 2, ledByMember: true, maxCapacity: 10, memberCount: 9 }),
      group({ id: 3, ledByMember: false, maxCapacity: 10, memberCount: 2 }),
      group({ id: 4, ledByMember: true, maxCapacity: null, memberCount: 0 }),
      group({ id: 5, ledByMember: true, maxCapacity: 10, memberCount: 1 }),
    ];

    expect(ids(inviteLinkCommunities(member({ communities })))).toEqual([
      5, 2, 4, 3, 1,
    ]);
  });

  it("keeps a full led group but drops a joined group that is full or closed to member invites", () => {
    const communities = [
      group({ id: 1, ledByMember: true, maxCapacity: 2, memberCount: 2 }),
      group({ id: 2, ledByMember: false, maxCapacity: 3, memberCount: 2 }),
      group({
        id: 3,
        ledByMember: false,
        maxCapacity: 10,
        memberCount: 0,
        allowMemberInvites: false,
      }),
    ];

    expect(ids(inviteLinkCommunities(member({ communities })))).toEqual([1]);
  });
});

describe("where links that name no group lead", () => {
  const led = group({
    id: 1,
    ledByMember: true,
    maxCapacity: 10,
    memberCount: 0,
  });
  const joined = group({
    id: 2,
    ledByMember: false,
    maxCapacity: 10,
    memberCount: 0,
  });
  const full = group({
    id: 3,
    ledByMember: false,
    maxCapacity: 1,
    memberCount: 1,
  });

  it("sends both to the group the member's personal link is locked to", () => {
    const locked = member({
      communities: [led, joined],
      inviteCommunityId: joined.id,
    });
    expect(personalLinkDestination(locked)?.id).toBe(joined.id);
    expect(taskLinkDestination(locked)?.id).toBe(joined.id);
  });

  it("never moves a personal link to another group, unlike a task link", () => {
    for (const inviteCommunityId of [full.id, null]) {
      const unplaceable = member({
        communities: [full, led],
        inviteCommunityId,
      });
      expect(personalLinkDestination(unplaceable)).toBeNull();
      expect(taskLinkDestination(unplaceable)?.id).toBe(led.id);
    }
  });

  it("is null when no group can take people", () => {
    expect(taskLinkDestination(member({ communities: [] }))).toBeNull();
  });
});

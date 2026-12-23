import type { InviteLinkCommunityDto } from "../client";
import { inviteChoice, InviteChoiceKind } from "./useInviteLink";

const group = (id: number): InviteLinkCommunityDto => ({
  id,
  name: `Group ${id}`,
  photo: null,
  memberCount: 1,
});
const [first, second] = [group(1), group(2)];
const inviteLink = {
  destination: second,
  options: [first, second],
  groupLinkSignupCount: 0,
};

describe("inviteChoice", () => {
  it("starts on the personal link's group, else the first the member can fill", () => {
    const choose = (destination: InviteLinkCommunityDto | null) =>
      inviteChoice({
        inviteLink: { ...inviteLink, destination },
        picked: undefined,
      });
    expect(choose(second)).toEqual({
      kind: InviteChoiceKind.Group,
      group: second,
    });
    expect(choose(null)).toEqual({
      kind: InviteChoiceKind.Group,
      group: first,
    });
  });

  it("follows the pick, no group included", () => {
    expect(inviteChoice({ inviteLink, picked: 1 })).toEqual({
      kind: InviteChoiceKind.Group,
      group: first,
    });
    expect(inviteChoice({ inviteLink, picked: null })).toEqual({
      kind: InviteChoiceKind.NoGroup,
    });
  });

  it("drops a pick the member can no longer fill", () => {
    expect(inviteChoice({ inviteLink, picked: 9 })).toEqual({
      kind: InviteChoiceKind.Group,
      group: second,
    });
  });

  it("leaves it to staff when the member can fill no group", () => {
    expect(
      inviteChoice({
        inviteLink: { ...inviteLink, destination: null, options: [] },
        picked: undefined,
      }),
    ).toEqual({ kind: InviteChoiceKind.Staff });
  });
});

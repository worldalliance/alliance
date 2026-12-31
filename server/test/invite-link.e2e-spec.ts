import { CommunityPlacementService } from "src/community/community-placement.service";
import { CommunityService } from "src/community/community.service";
import { Community } from "src/community/entities/community.entity";
import { ContractService } from "src/contract/contract.service";
import { softDeleteCascade } from "src/datasources/soft-delete";
import { MessagingModule } from "src/messaging/messaging.module";
import { InviteShareUrlsService } from "src/share-urls/invite-share-urls.service";
import { ShareUrlsService } from "src/share-urls/share-urls.service";
import type {
  GroupInviteLinkDto,
  InviteLinkDto,
} from "src/user/dto/invite-link.dto";
import { ReferralSource, User } from "src/user/entities/user.entity";
import { ReferralService } from "src/user/referral.service";
import request from "supertest";
import {
  closeTestApp,
  createTestApp,
  signAccessToken,
  TestContext,
} from "./e2e-test-utils";
import { GroupJoinFixtures } from "./group-join-fixtures";

describe("A member's invite links (e2e)", () => {
  let ctx: TestContext;
  let fx: GroupJoinFixtures;
  let contractService: ContractService;

  beforeAll(async () => {
    ctx = await createTestApp([MessagingModule]);
    fx = new GroupJoinFixtures(ctx);
    contractService = ctx.app.get(ContractService);
  }, 50000);

  afterEach(async () => {
    await fx.cleanUp();
  });

  afterAll(async () => {
    await closeTestApp(ctx.app);
  });

  const auth = (member: User) =>
    [
      "Authorization",
      `Bearer ${signAccessToken(ctx.jwtService, member)}`,
    ] as const;

  const getInviteLink = async (member: User): Promise<InviteLinkDto> =>
    (
      await request(ctx.app.getHttpServer())
        .get("/user/invite-link")
        .set(...auth(member))
        .expect(200)
    ).body;

  const requestGroupLink = (member: User, communityId: number) =>
    request(ctx.app.getHttpServer())
      .post("/user/invite-link/group")
      .set(...auth(member))
      .send({ communityId });

  const groupLinkCode = async (
    member: User,
    communityId: number,
  ): Promise<string> => {
    const body: GroupInviteLinkDto = (
      await requestGroupLink(member, communityId).expect(201)
    ).body;
    return body.code;
  };

  const sign = async (invitee: User) => {
    await contractService.signContract({
      userId: invitee.id,
      signedName: "Invitee",
      viaTaskForm: false,
      contractId: ctx.defaultContractId,
    });
    const signed = await fx.userRepo.findOneOrFail({
      where: { id: invitee.id },
      relations: { communities: true },
    });
    return {
      groups: signed.communities!.map((c) => c.id),
      waitingForStaff: signed.undergoingGroupAssignment,
    };
  };

  const registerThrough = async (code: string): Promise<User> => {
    const resolution = await ctx.app.get(ReferralService).resolveReferral(code);
    if (resolution?.kind !== "user") {
      throw new Error("the code should name its inviter");
    }
    const { user, shareUrl, referralSource } = resolution;
    return fx.createUser(
      {
        referredBy: user,
        referralSource,
        referredByShareUrl: shareUrl,
        inviteAssignmentKind: shareUrl?.inviteAssignmentKind ?? null,
        inviteAssignmentCommunityId:
          shareUrl?.inviteAssignmentCommunityId ?? null,
      },
      { signed: false },
    );
  };

  const joinThrough = async (code: string) => sign(await registerThrough(code));

  const joinThroughPersonalLink = async (referrer: User) =>
    sign(
      await fx.createUser(
        { referredBy: referrer, referralSource: ReferralSource.ReferralLink },
        { signed: false },
      ),
    );

  const lockPersonalLink = (member: User, group: Community) =>
    fx.userRepo.update(member.id, { inviteCommunityId: group.id });

  const memberOfTwoGroups = async () => {
    const otherLeader = await fx.createUser();
    const member = await fx.createUser();
    const led = await fx.createGroup({ leaders: [member], members: [member] });
    const joined = await fx.createGroup({
      leaders: [otherLeader],
      members: [otherLeader, member],
    });
    return { otherLeader, member, led, joined };
  };

  it("gives each group its own link, the same one every time", async () => {
    const { otherLeader, member, led, joined } = await memberOfTwoGroups();

    const ledCode = await groupLinkCode(member, led.id);
    const joinedCode = await groupLinkCode(member, joined.id);

    expect(ledCode).not.toBe(joinedCode);
    expect(await groupLinkCode(member, led.id)).toBe(ledCode);
    expect(await groupLinkCode(otherLeader, joined.id)).not.toBe(joinedCode);
  });

  it("makes one link when a group's is first asked for twice at once", async () => {
    const { member, led } = await memberOfTwoGroups();
    const codes = await Promise.all(
      Array.from({ length: 4 }, () => groupLinkCode(member, led.id)),
    );
    expect(new Set(codes).size).toBe(1);
  });

  it("keeps sending people to a link's group after links to other groups are used", async () => {
    const { member, led, joined } = await memberOfTwoGroups();
    const ledCode = await groupLinkCode(member, led.id);
    const joinedCode = await groupLinkCode(member, joined.id);

    expect((await joinThrough(joinedCode)).groups).toEqual([joined.id]);
    expect((await joinThrough(ledCode)).groups).toEqual([led.id]);
    expect((await joinThrough(joinedCode)).groups).toEqual([joined.id]);
    expect((await getInviteLink(member)).linkSignupCount).toBe(3);
  });

  it("stores a group's link as one a release from before it can serve", async () => {
    const { member, led } = await memberOfTwoGroups();
    await groupLinkCode(member, led.id);
    const shareUrls = ctx.app.get(ShareUrlsService);
    const [lasting] = await shareUrls.findForUser(member.id);
    expect(lasting.shareUrl).toMatchObject({
      duplicate: true,
      inviteAssignmentKind: "community",
      inviteAssignmentCommunityId: led.id,
    });

    const plain = await shareUrls.getOrCreateForInvite({
      type: "user",
      userId: member.id,
    });
    expect(plain.inviteAssignmentKind).toBeNull();
  });

  it("lets a group with lasting links be deleted", async () => {
    const { member, led, joined } = await memberOfTwoGroups();
    const codes = [
      await groupLinkCode(member, led.id),
      await groupLinkCode(member, joined.id),
    ];
    await softDeleteCascade(ctx.dataSource.manager, {
      target: Community,
      ids: [led.id, joined.id],
    });
    for (const code of codes) {
      expect(await joinThrough(code)).toEqual({
        groups: [],
        waitingForStaff: true,
      });
    }
  });

  it("leaves people to staff, not another group, once the link's group can't take them", async () => {
    const { member, joined } = await memberOfTwoGroups();
    const code = await groupLinkCode(member, joined.id);
    const invitee = await registerThrough(code);
    await fx.communityRepo.update(joined.id, { maxCapacity: 1 });

    expect(await sign(invitee)).toEqual({ groups: [], waitingForStaff: true });
    await requestGroupLink(member, joined.id).expect(400);
  });

  it("fills a leader's group past its size limit", async () => {
    const { member, led } = await memberOfTwoGroups();
    await fx.communityRepo.update(led.id, { maxCapacity: 0 });
    const code = await groupLinkCode(member, led.id);
    expect((await joinThrough(code)).groups).toEqual([led.id]);
  });

  it("refuses a link into a group the member isn't in", async () => {
    const { otherLeader, led } = await memberOfTwoGroups();
    await requestGroupLink(otherLeader, led.id).expect(400);
  });

  it("keeps a personal link on the group it is locked to", async () => {
    const { member, led, joined } = await memberOfTwoGroups();
    await lockPersonalLink(member, joined);

    const summary = (group: Community) => ({
      id: group.id,
      name: group.name,
      photo: null,
      memberCount: group.id === led.id ? 0 : 1,
    });
    expect(await getInviteLink(member)).toEqual({
      destination: summary(joined),
      options: [summary(led), summary(joined)],
      linkSignupCount: 0,
    });
    await groupLinkCode(member, led.id);
    expect((await joinThroughPersonalLink(member)).groups).toEqual([joined.id]);

    await fx.communityRepo.update(joined.id, {
      public: false,
      allowMemberInvites: false,
    });
    expect((await getInviteLink(member)).destination).toBeNull();
    expect(await joinThroughPersonalLink(member)).toEqual({
      groups: [],
      waitingForStaff: true,
    });
  });

  it("locks a personal link to the first group its owner leads", async () => {
    const communities = ctx.app.get(CommunityService);
    const creator = await fx.createUser();
    const create = (name: string) =>
      communities.createCommunity(creator.id, {
        name,
        description: "",
        public: false,
        allowMemberInvites: true,
        allowStaffAssignments: false,
        maxCapacity: 10,
      });
    const first = await create("First");
    await create("Second");
    expect((await joinThroughPersonalLink(creator)).groups).toEqual([first.id]);

    const { joined } = await memberOfTwoGroups();
    const promoted = await fx.createUser();
    const placement = ctx.app.get(CommunityPlacementService);
    await placement.addLeaderAdmin(joined.id, promoted.id);
    expect((await getInviteLink(promoted)).destination?.id).toBe(joined.id);

    const { led: other } = await memberOfTwoGroups();
    await placement.addLeaderAdmin(other.id, promoted.id);
    expect((await getInviteLink(promoted)).destination?.id).toBe(joined.id);
  });

  it("counts signups through the personal link", async () => {
    const { member } = await memberOfTwoGroups();
    await joinThroughPersonalLink(member);
    expect((await getInviteLink(member)).linkSignupCount).toBe(1);
  });

  it("no longer lets the old group picker move a personal link", async () => {
    const { member, led, joined } = await memberOfTwoGroups();
    await lockPersonalLink(member, joined);
    await request(ctx.app.getHttpServer())
      .put("/user/invite-link")
      .set(...auth(member))
      .send({ communityId: led.id })
      .expect(404);
    expect((await getInviteLink(member)).destination?.id).toBe(joined.id);
  });

  it("keeps group links out of the older links and fixed to their group", async () => {
    const { member, led } = await memberOfTwoGroups();
    await groupLinkCode(member, led.id);
    const service = ctx.app.get(InviteShareUrlsService);
    const older = await service.createDuplicateInviteForUser(
      member.id,
      "Older",
      led.id,
    );

    expect(
      (await service.findInvitesForUser(member.id)).map((l) => l.shareUrl.id),
    ).toEqual([older.id]);

    const lasting = (
      await ctx.app
        .get(ShareUrlsService)
        .findForOwner({ type: "user", userId: member.id })
    ).find((l) => l.shareUrl.lastingInviteCommunityId !== null)!.shareUrl;
    await expect(
      service.updateInviteForUser({
        id: lasting.id,
        userId: member.id,
        communityId: null,
      }),
    ).rejects.toThrow("always leads to the same group");
    await expect(
      service.deleteInviteForUser(lasting.id, member.id),
    ).rejects.toThrow();
  });
});

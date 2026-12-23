import { ContractService } from "src/contract/contract.service";
import { MessagingModule } from "src/messaging/messaging.module";
import type { InviteLinkDto } from "src/user/dto/invite-link.dto";
import { ReferralSource, User } from "src/user/entities/user.entity";
import request from "supertest";
import {
  closeTestApp,
  createTestApp,
  signAccessToken,
  TestContext,
} from "./e2e-test-utils";
import { GroupJoinFixtures } from "./group-join-fixtures";

describe("A member's invite link (e2e)", () => {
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

  const getInviteLink = async (member: User): Promise<InviteLinkDto> =>
    (
      await request(ctx.app.getHttpServer())
        .get("/user/invite-link")
        .set(
          "Authorization",
          `Bearer ${signAccessToken(ctx.jwtService, member)}`,
        )
        .expect(200)
    ).body;

  const putInviteLink = (member: User, communityId: number | null) =>
    request(ctx.app.getHttpServer())
      .put("/user/invite-link")
      .set("Authorization", `Bearer ${signAccessToken(ctx.jwtService, member)}`)
      .send({ communityId });

  const groupsAfterSigning = async (referrer: User): Promise<number[]> => {
    const invitee = await fx.createUser(
      { referredBy: referrer, referralSource: ReferralSource.ReferralLink },
      { signed: false },
    );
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
    return signed.communities!.map((c) => c.id);
  };

  it("places a member's invitee in the group they belong to when they lead none", async () => {
    const leader = await fx.createUser();
    const member = await fx.createUser();
    const group = await fx.createGroup({
      leaders: [leader],
      members: [leader, member],
    });

    const summary = {
      id: group.id,
      name: group.name,
      photo: null,
      memberCount: 1,
    };
    expect(await getInviteLink(member)).toEqual({
      destination: summary,
      options: [summary],
    });
    expect(await groupsAfterSigning(member)).toEqual([group.id]);
  });

  it("queues staff assignment when the member's group is closed to member invites", async () => {
    const leader = await fx.createUser();
    const member = await fx.createUser();
    await fx.communityRepo.save(
      fx.communityRepo.create({
        name: "Closed Group",
        public: false,
        allowMemberInvites: false,
        allowStaffAssignments: false,
        maxCapacity: null,
        leaders: [leader],
        users: [leader, member],
      }),
    );

    expect((await getInviteLink(member)).destination).toBeNull();
    expect(await groupsAfterSigning(member)).toEqual([]);
  });

  it("fills the group the member picked over a group they lead", async () => {
    const otherLeader = await fx.createUser();
    const member = await fx.createUser();
    const led = await fx.createGroup({ leaders: [member], members: [member] });
    const joined = await fx.createGroup({
      leaders: [otherLeader],
      members: [otherLeader, member],
    });

    expect((await getInviteLink(member)).destination?.id).toBe(led.id);
    const picked: InviteLinkDto = (
      await putInviteLink(member, joined.id).expect(200)
    ).body;
    expect(picked.destination?.id).toBe(joined.id);
    expect(await groupsAfterSigning(member)).toEqual([joined.id]);

    await putInviteLink(member, null).expect(200);
    expect((await getInviteLink(member)).destination?.id).toBe(led.id);
  });

  it("refuses a group the member's link can't fill", async () => {
    const leader = await fx.createUser();
    const member = await fx.createUser();
    const elsewhere = await fx.createGroup({
      leaders: [leader],
      members: [leader],
    });

    await putInviteLink(member, elsewhere.id).expect(400);
    expect(
      (await fx.userRepo.findOneByOrFail({ id: member.id })).inviteCommunityId,
    ).toBeNull();
  });
});

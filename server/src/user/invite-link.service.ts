import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
  type StoredInviteAssignment,
  StoredInviteAssignmentKind,
} from "src/share-urls/invite-assignment";
import { ShareUrlsService } from "src/share-urls/share-urls.service";
import type { Repository } from "typeorm";
import type { InviteLink } from "./dto/invite-link.dto";
import { User } from "./entities/user.entity";
import {
  inviteLinkCommunities,
  personalLinkDestination,
} from "./invite-link-destination";

@Injectable()
export class InviteLinkService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly shareUrlsService: ShareUrlsService,
  ) {}

  private loadMember(userId: number): Promise<User> {
    return this.userRepository.findOneOrFail({
      where: { id: userId },
      relations: { communities: { users: true, leaders: true } },
    });
  }

  async getInviteLink(userId: number): Promise<InviteLink> {
    const [member, groupLinkSignupCount] = await Promise.all([
      this.loadMember(userId),
      this.shareUrlsService.countGroupLinkSignups(userId),
    ]);
    return {
      destination: personalLinkDestination(member),
      options: inviteLinkCommunities(member),
      groupLinkSignupCount,
    };
  }

  /** The code of the member's one lasting link into a group, or into none. */
  async getGroupLinkCode(params: {
    userId: number;
    communityId: number | null;
  }): Promise<string> {
    const { userId, communityId } = params;
    if (communityId !== null) {
      const member = await this.loadMember(userId);
      if (!inviteLinkCommunities(member).some((c) => c.id === communityId)) {
        throw new BadRequestException(
          "Your invite link can't place people in that group.",
        );
      }
    }
    const assignment: StoredInviteAssignment =
      communityId === null
        ? { kind: StoredInviteAssignmentKind.None }
        : { kind: StoredInviteAssignmentKind.Community, communityId };
    const { sid } = await this.shareUrlsService.getOrCreateForInvite(
      { type: "user", userId },
      assignment,
    );
    if (sid === null)
      throw new Error("an invite link was saved without a code");
    return sid;
  }
}

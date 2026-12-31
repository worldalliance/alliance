import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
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
    const [member, linkSignupCount] = await Promise.all([
      this.loadMember(userId),
      this.shareUrlsService.countLinkSignups(userId),
    ]);
    return {
      destination: personalLinkDestination(member),
      options: inviteLinkCommunities(member),
      linkSignupCount,
    };
  }

  /** The code of the member's one lasting link into a group. */
  async getGroupLinkCode(params: {
    userId: number;
    communityId: number;
  }): Promise<string> {
    const { userId, communityId } = params;
    const member = await this.loadMember(userId);
    if (!inviteLinkCommunities(member).some((c) => c.id === communityId)) {
      throw new BadRequestException(
        "Your invite link can't place people in that group.",
      );
    }
    const { sid } = await this.shareUrlsService.getOrCreateLastingInvite(
      userId,
      communityId,
    );
    if (sid === null)
      throw new Error("an invite link was saved without a code");
    return sid;
  }
}

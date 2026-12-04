import { BadRequestException, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { updateLive } from "src/datasources/soft-delete";
import type { Repository } from "typeorm";
import type { InviteLink } from "./dto/invite-link.dto";
import { User } from "./entities/user.entity";
import {
  inviteLinkCommunities,
  inviteLinkDestination,
} from "./invite-link-destination";

function inviteLinkOf(member: User): InviteLink {
  return {
    destination: inviteLinkDestination(member),
    options: inviteLinkCommunities(member),
  };
}

@Injectable()
export class InviteLinkService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  private loadMember(userId: number): Promise<User> {
    return this.userRepository.findOneOrFail({
      where: { id: userId },
      relations: { communities: { users: true, leaders: true } },
    });
  }

  async getInviteLink(userId: number): Promise<InviteLink> {
    return inviteLinkOf(await this.loadMember(userId));
  }

  async setInviteCommunity(params: {
    userId: number;
    communityId: number | null;
  }): Promise<InviteLink> {
    const { userId, communityId } = params;
    const member = await this.loadMember(userId);
    if (
      communityId !== null &&
      !inviteLinkCommunities(member).some((c) => c.id === communityId)
    ) {
      throw new BadRequestException(
        "Your invite link can't place people in that group.",
      );
    }
    await updateLive(this.userRepository.manager, {
      target: User,
      id: userId,
      changes: { inviteCommunityId: communityId },
    });
    member.inviteCommunityId = communityId;
    return inviteLinkOf(member);
  }
}

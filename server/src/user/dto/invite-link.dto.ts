import { getMemberCount } from "@alliance/common/community";
import { ApiProperty, PickType } from "@nestjs/swagger";
import { IsInt, Min, ValidateIf } from "class-validator";
import { Community } from "src/community/entities/community.entity";

export class InviteLinkCommunityDto extends PickType(Community, [
  "id",
  "name",
  "photo",
] as const) {
  @ApiProperty({ description: "Members who don't lead the group." })
  memberCount: number;

  constructor(input: Community) {
    super();
    this.id = input.id;
    this.name = input.name;
    this.photo = input.photo;
    this.memberCount = getMemberCount(input);
  }
}

export type InviteLink = {
  destination: Community | null;
  options: Community[];
  linkSignupCount: number;
};

export class InviteLinkDto {
  @ApiProperty({
    type: InviteLinkCommunityDto,
    nullable: true,
    description:
      "The one group the member's personal link, which names none, fills. Null means staff place the people who use it.",
  })
  destination: InviteLinkCommunityDto | null;

  @ApiProperty({
    type: InviteLinkCommunityDto,
    isArray: true,
    description: "Every group the member can currently invite people into.",
  })
  options: InviteLinkCommunityDto[];

  @ApiProperty({
    minimum: 0,
    description:
      "Accounts created through the member's personal link and per-group links.",
  })
  linkSignupCount: number;

  constructor(input: InviteLink) {
    this.destination = input.destination
      ? new InviteLinkCommunityDto(input.destination)
      : null;
    this.options = input.options.map((c) => new InviteLinkCommunityDto(c));
    this.linkSignupCount = input.linkSignupCount;
  }
}

export class GetGroupInviteLinkDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description: "The group the link fills, or null for a link into no group.",
  })
  @ValidateIf((_object, value) => value !== null)
  @IsInt()
  @Min(1)
  communityId: number | null;
}

export class GroupInviteLinkDto {
  @ApiProperty({
    description: "The link's referral code, the same on every request.",
  })
  code: string;

  constructor(code: string) {
    this.code = code;
  }
}

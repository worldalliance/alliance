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
};

export class InviteLinkDto {
  @ApiProperty({
    type: InviteLinkCommunityDto,
    nullable: true,
    description:
      "The group the next person through the member's link joins. Null means staff assign them.",
  })
  destination: InviteLinkCommunityDto | null;

  @ApiProperty({
    type: InviteLinkCommunityDto,
    isArray: true,
    description: "Every group the member's link can currently place people in.",
  })
  options: InviteLinkCommunityDto[];

  constructor(input: InviteLink) {
    this.destination = input.destination
      ? new InviteLinkCommunityDto(input.destination)
      : null;
    this.options = input.options.map((c) => new InviteLinkCommunityDto(c));
  }
}

export class UpdateInviteLinkDto {
  @ApiProperty({
    type: Number,
    nullable: true,
    description: "The group to fill first, or null to choose automatically.",
  })
  @ValidateIf((_object, value) => value !== null)
  @IsInt()
  @Min(1)
  communityId: number | null;
}

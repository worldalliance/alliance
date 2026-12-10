import { MEMBER_SEARCH_MAX_LENGTH } from "@alliance/common/impersonation";
import { ApiProperty, PickType } from "@nestjs/swagger";
import { IsInt, IsString, Matches, MaxLength } from "class-validator";
import { User } from "../../user/entities/user.entity";

export class ViewedMemberDto {
  @ApiProperty({
    description: "The member the page asking was loaded to impersonate",
  })
  @IsInt()
  viewedId: number;
}

export class ImpersonationCandidateSearchDto {
  @ApiProperty({
    description: "Part of a name, or a member number",
    maxLength: MEMBER_SEARCH_MAX_LENGTH,
  })
  @IsString()
  @MaxLength(MEMBER_SEARCH_MAX_LENGTH)
  @Matches(/^[^\0\p{Cs}]*$/u, { message: "No name has that character." })
  query: string;
}

export type ImpersonationCandidate = Pick<User, "id" | "name">;

export class ImpersonationCandidateDto extends PickType(User, ["id", "name"]) {
  constructor(input: ImpersonationCandidate) {
    super();
    this.id = input.id;
    this.name = input.name;
  }
}

export type ImpersonationCandidates = { candidates: ImpersonationCandidate[] };

export class ImpersonationCandidatesDto {
  @ApiProperty({ type: () => ImpersonationCandidateDto, isArray: true })
  candidates: ImpersonationCandidateDto[];

  constructor(input: ImpersonationCandidates) {
    this.candidates = input.candidates.map(
      (candidate) => new ImpersonationCandidateDto(candidate),
    );
  }
}

export class StopImpersonatingResponseDto {
  @ApiProperty({
    description:
      "Whether the admin has their own session back; otherwise the browser is signed out",
  })
  restored: boolean;

  constructor(restored: boolean) {
    this.restored = restored;
  }
}

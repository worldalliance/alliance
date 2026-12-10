import { ApiProperty } from "@nestjs/swagger";
import { IsInt } from "class-validator";

export class ViewedMemberDto {
  @ApiProperty({
    description: "The member the page asking was loaded to impersonate",
  })
  @IsInt()
  viewedId: number;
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

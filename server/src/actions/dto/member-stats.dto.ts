import {
  MemberStat,
  type MemberStats,
} from "@alliance/common/forms/member-stats";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsISO8601, IsOptional, Matches } from "class-validator";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export class MemberStatsDto {
  @ApiProperty()
  tasksCompleted: number;

  @ApiProperty()
  tasksAssigned: number;

  @ApiProperty()
  coParticipants: number;

  constructor(input: MemberStats) {
    this.tasksCompleted = input[MemberStat.TasksCompleted];
    this.tasksAssigned = input[MemberStat.TasksAssigned];
    this.coParticipants = input[MemberStat.CoParticipants];
  }
}

export class MemberStatsQueryDto {
  @ApiPropertyOptional({
    description: "The form showing the stats, whose own task they leave out",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  formId?: number;

  @ApiPropertyOptional({
    description: "Counts only tasks that opened on or after this day",
    format: "date",
  })
  @IsOptional()
  @Matches(ISO_DAY)
  @IsISO8601({ strict: true })
  from?: string;

  @ApiPropertyOptional({
    description: "Counts only tasks that opened on or before this day",
    format: "date",
  })
  @IsOptional()
  @Matches(ISO_DAY)
  @IsISO8601({ strict: true })
  to?: string;
}

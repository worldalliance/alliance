import {
  MemberStat,
  type MemberStats,
} from "@alliance/common/forms/member-stats";
import { ApiProperty } from "@nestjs/swagger";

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

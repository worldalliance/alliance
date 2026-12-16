import { ApiProperty } from "@nestjs/swagger";
import type {
  ContractRetentionCohort,
  ContractRetentionPoint,
} from "./contract-retention";

export class ContractRetentionPointDto {
  @ApiProperty()
  day: number;

  @ApiProperty()
  retainedCount: number;

  @ApiProperty()
  rate: number;

  constructor(input: ContractRetentionPoint) {
    this.day = input.day;
    this.retainedCount = input.retainedCount;
    this.rate = input.rate;
  }
}

export class ContractRetentionCohortDto {
  @ApiProperty()
  startDate: string;

  @ApiProperty()
  endDate: string;

  @ApiProperty()
  cohortSize: number;

  @ApiProperty({ type: () => ContractRetentionPointDto, isArray: true })
  points: ContractRetentionPointDto[];

  constructor(input: ContractRetentionCohort) {
    this.startDate = input.startDate;
    this.endDate = input.endDate;
    this.cohortSize = input.cohortSize;
    this.points = input.points.map(
      (point) => new ContractRetentionPointDto(point),
    );
  }
}

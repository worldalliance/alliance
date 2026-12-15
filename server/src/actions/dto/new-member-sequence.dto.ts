import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsInt, ValidateIf } from "class-validator";
import { ActionAvailability } from "../entities/action.entity";
import type { NewMemberSequence } from "../entities/new-member-sequence.entity";
import { ActionSummaryDto } from "./scheduled-plans.dto";

export class NewMemberSequenceDto {
  @ApiProperty({ type: () => ActionSummaryDto, nullable: true })
  firstAction: ActionSummaryDto | null;

  @ApiProperty({ type: () => ActionSummaryDto, nullable: true })
  secondAction: ActionSummaryDto | null;

  /** When both picks were first set; members who first signed earlier are never on the sequence. */
  @ApiProperty({ type: Date, nullable: true })
  firstConfiguredAt: Date | null;

  constructor(input: NewMemberSequence) {
    this.firstAction = input.firstAction
      ? new ActionSummaryDto(input.firstAction)
      : null;
    this.secondAction = input.secondAction
      ? new ActionSummaryDto(input.secondAction)
      : null;
    this.firstConfiguredAt = input.firstConfiguredAt;
  }
}

export class UpdateNewMemberSequenceDto {
  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  firstActionId: number | null;

  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  secondActionId: number | null;
}

export class UpdateActionAvailabilityDto {
  @ApiProperty({ enum: ActionAvailability, enumName: "ActionAvailability" })
  @IsEnum(ActionAvailability)
  availability: ActionAvailability;
}

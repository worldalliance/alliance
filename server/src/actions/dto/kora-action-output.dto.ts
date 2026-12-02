import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean } from "class-validator";
import type { KoraActionOutput } from "../kora-action-output.service";
import { FormResponseOutputDto } from "./action-activity.dto";

export class KoraActionOutputDto {
  @ApiPropertyOptional({ type: () => FormResponseOutputDto })
  output?: FormResponseOutputDto;

  @ApiProperty()
  sharePublicly: boolean;

  constructor(input: KoraActionOutput) {
    this.output = input.output
      ? new FormResponseOutputDto(input.output)
      : undefined;
    this.sharePublicly = input.sharePublicly;
  }
}

export class ShareKoraActionOutputDto {
  @ApiProperty()
  @IsBoolean()
  sharePublicly: boolean;
}

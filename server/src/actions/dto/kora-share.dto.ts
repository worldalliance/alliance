import { KoraShareChoice } from "@alliance/common/kora";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum } from "class-validator";
import type {
  KoraShare,
  KoraSharedItem,
  KoraSharingChoice,
} from "../kora-share.service";

export class KoraSharePreviewsDto {
  @ApiProperty()
  ages: string;

  @ApiProperty()
  topics: string;

  @ApiProperty()
  bench: string;

  constructor(input: Record<KoraSharingChoice, string>) {
    this.ages = input[KoraShareChoice.Ages];
    this.topics = input[KoraShareChoice.Topics];
    this.bench = input[KoraShareChoice.Bench];
  }
}

export class KoraShareDto {
  @ApiProperty({ enum: KoraShareChoice, enumName: "KoraShareChoice" })
  choice: KoraShareChoice;

  @ApiProperty({ type: String, nullable: true })
  sharedStatement: string | null;

  @ApiProperty({ type: Date, nullable: true })
  sharedAt: Date | null;

  @ApiProperty({
    type: () => KoraSharePreviewsDto,
    description: "The statement each choice would share, built from this review",
  })
  previews: KoraSharePreviewsDto;

  constructor(input: KoraShare) {
    this.choice = input.choice;
    this.sharedStatement = input.sharedStatement;
    this.sharedAt = input.sharedAt;
    this.previews = new KoraSharePreviewsDto(input.previews);
  }
}

export class MaybeKoraShareDto {
  @ApiPropertyOptional({
    type: () => KoraShareDto,
    description: "Absent when the member has no finished review to share",
  })
  share?: KoraShareDto;

  constructor(input: KoraShare | null) {
    this.share = input ? new KoraShareDto(input) : undefined;
  }
}

export class ChooseKoraShareDto {
  @ApiProperty({ enum: KoraShareChoice, enumName: "KoraShareChoice" })
  @IsEnum(KoraShareChoice)
  choice: KoraShareChoice;
}

export class KoraSharedItemDto {
  @ApiProperty()
  actionId: number;

  @ApiProperty()
  actionName: string;

  @ApiProperty()
  statement: string;

  @ApiProperty({ type: Date })
  sharedAt: Date;

  constructor(input: KoraSharedItem) {
    this.actionId = input.actionId;
    this.actionName = input.actionName;
    this.statement = input.statement;
    this.sharedAt = input.sharedAt;
  }
}

export class KoraSharedListDto {
  @ApiProperty({ type: () => KoraSharedItemDto, isArray: true })
  items: KoraSharedItemDto[];

  constructor(input: KoraSharedItem[]) {
    this.items = input.map((item) => new KoraSharedItemDto(item));
  }
}

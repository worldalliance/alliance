import { ApiProperty } from "@nestjs/swagger";
import { IsInt, IsString } from "class-validator";
import type { ShareCard } from "../entities/share-card.entity";
import { shareCardImageUrl, shareCardPageUrl } from "../share-card-urls";

export class ShareCardRequestDto {
  @ApiProperty()
  @IsInt()
  formId: number;

  @ApiProperty()
  @IsString()
  backgroundId: string;
}

export class PrepareShareCardDto {
  @ApiProperty()
  @IsInt()
  formId: number;
}

export class SharedCardDto {
  @ApiProperty()
  url: string;

  @ApiProperty()
  imageUrl: string;

  @ApiProperty()
  backgroundId: string;

  constructor(card: ShareCard) {
    this.url = shareCardPageUrl(card.token);
    this.imageUrl = shareCardImageUrl(card.token);
    this.backgroundId = card.backgroundId;
  }
}

export class ShareCardPreviewDto {
  /** The card with the chosen background, as an image data URL. */
  @ApiProperty()
  image: string;

  constructor(jpeg: Buffer) {
    this.image = `data:image/jpeg;base64,${jpeg.toString("base64")}`;
  }
}

export class PublicShareCardDto {
  @ApiProperty()
  imageUrl: string;

  @ApiProperty()
  inviteUrl: string;

  @ApiProperty()
  memberName: string;

  constructor(input: { card: ShareCard; memberName: string }) {
    this.imageUrl = shareCardImageUrl(input.card.token);
    this.inviteUrl = input.card.inviteUrl;
    this.memberName = input.memberName;
  }
}

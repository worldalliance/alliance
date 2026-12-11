import {
  VideoCaptions,
  VideoConversionStatus,
} from "@alliance/common/video-conversion";
import { ApiProperty, ApiPropertyOptional, PickType } from "@nestjs/swagger";
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from "class-validator";
import { VideoConversion } from "../entities/video-conversion.entity";

export class CreateVideoConversionDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  filename: string;

  @ApiProperty({ enum: VideoCaptions, enumName: "VideoCaptions" })
  @IsEnum(VideoCaptions)
  captions: VideoCaptions;

  @ApiPropertyOptional({ description: "The .srt or .vtt file's name" })
  @IsOptional()
  @IsString()
  captionsFilename?: string;

  @ApiPropertyOptional({ description: "The .srt or .vtt file's text" })
  @IsOptional()
  @IsString()
  captionsText?: string;

  @ApiPropertyOptional({ description: "The video to replace, if any" })
  @IsOptional()
  @IsInt()
  videoId?: number;
}

export type VideoConversionUpload = {
  id: number;
  url: string;
  fields: Record<string, string>;
};

export class VideoConversionUploadDto {
  @ApiProperty()
  id: number;

  @ApiProperty({ description: "Where to POST the file as a form" })
  url: string;

  @ApiProperty({
    type: "object",
    additionalProperties: { type: "string" },
    description: "The form's fields, which go before the file",
  })
  fields: Record<string, string>;

  constructor(input: VideoConversionUpload) {
    this.id = input.id;
    this.url = input.url;
    this.fields = input.fields;
  }
}

export class VideoConversionDto extends PickType(VideoConversion, [
  "id",
  "videoId",
  "status",
  "originalFilename",
  "failureReason",
  "dateCreated",
]) {
  @ApiProperty({
    type: String,
    nullable: true,
    description: "The finished video's key, as a video block's src",
  })
  videoKey: string | null;

  constructor(input: VideoConversion) {
    super();
    this.id = input.id;
    this.videoId = input.videoId;
    this.status = input.status;
    this.originalFilename = input.originalFilename;
    this.failureReason = input.failureReason;
    this.dateCreated = input.dateCreated;
    this.videoKey =
      input.status === VideoConversionStatus.Ready
        ? (input.video?.key ?? null)
        : null;
  }
}

export type VideoConversionList = {
  available: boolean;
  conversions: VideoConversion[];
};

export class VideoConversionListDto {
  @ApiProperty({ description: "Whether this server can convert videos" })
  available: boolean;

  @ApiProperty({ type: VideoConversionDto, isArray: true })
  conversions: VideoConversionDto[];

  constructor(input: VideoConversionList) {
    this.available = input.available;
    this.conversions = input.conversions.map(
      (conversion) => new VideoConversionDto(conversion),
    );
  }
}

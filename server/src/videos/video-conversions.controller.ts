import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { AdminGuard } from "src/auth/guards/admin.guard";
import {
  CreateVideoConversionDto,
  VideoConversionDto,
  VideoConversionListDto,
  VideoConversionUploadDto,
} from "./dto/video-conversion.dto";
import { VideoConversionsService } from "./video-conversions.service";

@Controller("video-conversions")
@UseGuards(AdminGuard)
export class VideoConversionsController {
  constructor(private readonly conversions: VideoConversionsService) {}

  @Get()
  @ApiOkResponse({ type: VideoConversionListDto })
  async listVideoConversionsAdmin(): Promise<VideoConversionListDto> {
    return new VideoConversionListDto(await this.conversions.list());
  }

  @Get(":id")
  @ApiOkResponse({ type: VideoConversionDto })
  async getVideoConversionAdmin(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<VideoConversionDto> {
    return new VideoConversionDto(await this.conversions.get(id));
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: VideoConversionUploadDto })
  async createVideoConversionAdmin(
    @Body() body: CreateVideoConversionDto,
  ): Promise<VideoConversionUploadDto> {
    return new VideoConversionUploadDto(await this.conversions.create(body));
  }

  @Post(":id/start")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: VideoConversionDto })
  async startVideoConversionAdmin(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<VideoConversionDto> {
    return new VideoConversionDto(await this.conversions.start(id));
  }

  @Delete(":id")
  @ApiOkResponse()
  async dismissVideoConversionAdmin(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<void> {
    await this.conversions.dismiss(id);
  }
}

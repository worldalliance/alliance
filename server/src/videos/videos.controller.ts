import { S3Client } from "@aws-sdk/client-s3";
import {
  applyDecorators,
  BadRequestException,
  Controller,
  Delete,
  Get,
  Inject,
  NotFoundException,
  Param,
  Post,
  Res,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiOkResponse } from "@nestjs/swagger";
import type { Response } from "express";
import { AdminGuard } from "src/auth/guards/admin.guard";
import { pipeS3Object } from "src/s3/pipe-s3-object";
import { assetsBucket } from "../s3/assets-bucket";
import {
  DeleteVideoResponseDto,
  ReplaceVideoResponseDto,
  UploadVideoResponseDto,
  VideoDetailResponseDto,
  VideoListResponseDto,
} from "./dto/video-response.dto";
import { VideosService } from "./videos.service";

function VideoFilesUpload() {
  return applyDecorators(
    UseInterceptors(
      FilesInterceptor("files", 200, {
        limits: { fileSize: 5000 * 1024 * 1024 },
      }),
    ),
    ApiConsumes("multipart/form-data"),
    ApiBody({
      schema: {
        type: "object",
        properties: {
          files: {
            type: "array",
            items: { type: "string", format: "binary" },
          },
        },
      },
    }),
  );
}

const POSTER_MAX_BYTES = 10 * 1024 * 1024;

@Controller("videos")
export class VideosController {
  constructor(
    private readonly videosService: VideosService,
    @Inject("S3_CLIENT") private readonly s3: S3Client,
  ) {}

  @Post("upload")
  @UseGuards(AdminGuard)
  @VideoFilesUpload()
  @ApiOkResponse({ type: UploadVideoResponseDto })
  async uploadVideoAdmin(
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<UploadVideoResponseDto> {
    const video = await this.videosService.uploadVideo(files);
    return new UploadVideoResponseDto(video);
  }

  @Get()
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: VideoListResponseDto })
  async listVideosAdmin(): Promise<VideoListResponseDto> {
    const videos = await this.videosService.listVideos();
    return new VideoListResponseDto(videos);
  }

  @Get(":id/details")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: VideoDetailResponseDto })
  async getVideoDetailsAdmin(
    @Param("id") id: number,
  ): Promise<VideoDetailResponseDto> {
    const result = await this.videosService.getVideoDetails(id);
    if (!result) throw new NotFoundException();
    return new VideoDetailResponseDto(result);
  }

  @Post(":id/replace")
  @UseGuards(AdminGuard)
  @VideoFilesUpload()
  @ApiOkResponse({ type: ReplaceVideoResponseDto })
  async replaceVideoAdmin(
    @Param("id") id: number,
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<ReplaceVideoResponseDto> {
    const video = await this.videosService.replaceVideoContent(id, files);
    if (!video) throw new NotFoundException();
    return new ReplaceVideoResponseDto(video);
  }

  @Post(":id/poster")
  @UseGuards(AdminGuard)
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: POSTER_MAX_BYTES } }),
  )
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      required: ["file"],
      properties: { file: { type: "string", format: "binary" } },
    },
  })
  @ApiOkResponse()
  async setVideoPosterAdmin(
    @Param("id") id: number,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<void> {
    if (!file) throw new BadRequestException("No poster file was sent");
    const stored = await this.videosService.setVideoPoster(id, file.buffer);
    if (!stored) throw new NotFoundException();
  }

  @Get(":id/:filename")
  @ApiOkResponse()
  async streamVideoFile(
    @Param("id") id: number,
    @Param("filename") filename: string,
    @Res() res: Response,
  ): Promise<void> {
    const video = await this.videosService.getVideo(id);
    if (!video) throw new NotFoundException();

    await pipeS3Object({
      s3: this.s3,
      bucket: assetsBucket(),
      key: `${video.key}/${filename}`,
      res,
      contentType: filename.endsWith(".m3u8")
        ? "application/vnd.apple.mpegurl"
        : filename.endsWith(".ts")
          ? "video/MP2T"
          : undefined,
      // Replacing a video rewrites its files under the same names, and a
      // deleted video stops playing once this runs out twice: nginx caches a
      // file this long, then a player keeps nginx's copy this long again.
      maxAgeSeconds: 30,
    });
  }

  @Delete(":id")
  @UseGuards(AdminGuard)
  @ApiOkResponse({ type: DeleteVideoResponseDto })
  async deleteVideoAdmin(
    @Param("id") id: number,
  ): Promise<DeleteVideoResponseDto> {
    const video = await this.videosService.getVideo(id);
    if (!video) throw new NotFoundException();
    await this.videosService.deleteVideo(id);
    return new DeleteVideoResponseDto(true);
  }
}

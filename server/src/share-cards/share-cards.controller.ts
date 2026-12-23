import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Request,
  Res,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
} from "@nestjs/swagger";
import type { Response } from "express";
import { AuthGuard } from "src/auth/guards/auth.guard";
import type { JwtRequest } from "src/auth/tokens";
import {
  PrepareShareCardDto,
  PublicShareCardDto,
  ShareCardPreviewDto,
  ShareCardRequestDto,
  SharedCardDto,
} from "./dto/share-card.dto";
import { ShareCardContentService } from "./share-card-content.service";
import { ShareCardsService } from "./share-cards.service";

@Controller("shareCards")
export class ShareCardsController {
  constructor(
    private readonly shareCards: ShareCardsService,
    private readonly content: ShareCardContentService,
  ) {}

  @Post("prepare")
  @HttpCode(204)
  @UseGuards(AuthGuard)
  @ApiNoContentResponse()
  @ApiOperation({
    summary:
      "Gets the member's card ready while they fill in the form, so it draws quickly once they submit",
  })
  async prepare(
    @Request() req: JwtRequest,
    @Body() { formId }: PrepareShareCardDto,
  ): Promise<void> {
    await this.content.prepare({ formId, userId: req.user.sub });
  }

  @Get("preview")
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: ShareCardPreviewDto })
  @ApiOperation({
    summary: "The member's card for a form with a background, before sharing",
  })
  async preview(
    @Request() req: JwtRequest,
    @Query("formId", ParseIntPipe) formId: number,
    @Query("backgroundId") backgroundId: string,
  ): Promise<ShareCardPreviewDto> {
    return new ShareCardPreviewDto(
      await this.shareCards.preview({
        formId,
        userId: req.user.sub,
        backgroundId,
      }),
    );
  }

  @Post()
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: SharedCardDto })
  @ApiOperation({
    summary:
      "Shares the member's card with a background; sharing that background again returns the same card",
  })
  async share(
    @Request() req: JwtRequest,
    @Body() body: ShareCardRequestDto,
  ): Promise<SharedCardDto> {
    return new SharedCardDto(
      await this.shareCards.share({ ...body, userId: req.user.sub }),
    );
  }

  @Get(":token")
  @ApiOkResponse({ type: PublicShareCardDto })
  @ApiOperation({ summary: "A shared card's public page" })
  async findPublic(@Param("token") token: string): Promise<PublicShareCardDto> {
    return new PublicShareCardDto(await this.shareCards.findByToken(token));
  }

  @Get(":token/image.png")
  @ApiOkResponse({ type: StreamableFile, description: "The card as a PNG" })
  async image(
    @Param("token") token: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const png = await this.shareCards.image(token);
    res.set({
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=3600",
    });
    return new StreamableFile(png);
  }
}

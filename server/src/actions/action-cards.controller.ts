import {
  Controller,
  Get,
  ParseArrayPipe,
  Query,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiQuery } from "@nestjs/swagger";
import { AuthGuard } from "src/auth/guards/auth.guard";
import type { JwtRequest } from "src/auth/tokens";
import { ActionCardsService } from "./action-cards.service";
import { ActionCardsDto } from "./dto/action-card.dto";

@Controller("actionCards")
export class ActionCardsController {
  constructor(private readonly actionCards: ActionCardsService) {}

  @Get()
  @UseGuards(AuthGuard)
  @ApiOkResponse({ type: ActionCardsDto })
  @ApiOperation({
    summary: "Cards for a form's action-card question, as the member sees them",
  })
  @ApiQuery({ name: "ids", type: Number, isArray: true })
  async getCards(
    @Request() req: JwtRequest,
    @Query("ids", new ParseArrayPipe({ items: Number, separator: "," }))
    ids: number[],
  ): Promise<ActionCardsDto> {
    return new ActionCardsDto(
      await this.actionCards.cardsForUser({
        userId: req.user.sub,
        actionIds: ids,
      }),
    );
  }
}

import { ApiProperty } from "@nestjs/swagger";
import { getImageSource } from "src/images/images.service";
import type { ParsedFormResponse } from "src/tasks/entities/formresponse.entity";
import type { ActionUpdate } from "../entities/action-update.entity";
import type { Action } from "../entities/action.entity";
import { FormResponseOutputDto } from "./action-activity.dto";
import { ActionUpdateDto } from "./action-update.dto";

export type ActionCardInput = {
  action: Pick<Action, "id" | "name" | "image" | "usersCompleted">;
  latestUpdate: ActionUpdate | undefined;
  participantPictures: readonly string[];
  contribution: ParsedFormResponse | undefined;
};

export class ActionCardDto {
  @ApiProperty()
  actionId: number;

  @ApiProperty()
  name: string;

  @ApiProperty({ type: String, nullable: true })
  image: string | null;

  @ApiProperty()
  usersCompleted: number;

  /** A few completers' profile pictures, most recent first. */
  @ApiProperty({ type: String, isArray: true })
  participantPictures: string[];

  /** The newest update the member can see, as the home page's update cards show it. */
  @ApiProperty({ type: ActionUpdateDto, nullable: true })
  latestUpdate: ActionUpdateDto | null;

  /** The member's completed response, as their activity shows it. */
  @ApiProperty({ type: FormResponseOutputDto, nullable: true })
  contribution: FormResponseOutputDto | null;

  constructor(input: ActionCardInput) {
    const { action, latestUpdate, participantPictures, contribution } = input;
    this.actionId = action.id;
    this.name = action.name;
    this.image = action.image === null ? null : getImageSource(action.image);
    this.usersCompleted = action.usersCompleted;
    this.participantPictures = participantPictures.map(getImageSource);
    this.latestUpdate = latestUpdate
      ? new ActionUpdateDto({
          actionUpdate: latestUpdate,
          participantPictures: [...participantPictures],
        })
      : null;
    this.contribution = contribution
      ? new FormResponseOutputDto(contribution)
      : null;
  }
}

export class ActionCardsDto {
  /** In the order asked for, leaving out actions the member can't see. */
  @ApiProperty({ type: ActionCardDto, isArray: true })
  cards: ActionCardDto[];

  constructor(cards: ActionCardDto[]) {
    this.cards = cards;
  }
}

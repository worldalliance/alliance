import { ApiProperty } from "@nestjs/swagger";
import { getImageSource } from "src/images/images.service";
import type { ActionUpdate } from "../entities/action-update.entity";
import type { Action } from "../entities/action.entity";
import { ActionUpdateDto } from "./action-update.dto";

export type ActionCardInput = {
  action: Pick<Action, "id" | "name" | "image" | "usersCompleted">;
  startedAt: Date | null;
  latestUpdate: ActionUpdate | undefined;
  participantPictures: readonly string[];
  /** The member's own answers, or undefined when they haven't completed it. */
  completedAnswers: Record<string, unknown> | undefined;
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

  /** When members could first take the action. */
  @ApiProperty({ type: Date, nullable: true })
  startedAt: Date | null;

  /** A few completers' profile pictures, most recent first. */
  @ApiProperty({ type: String, isArray: true })
  participantPictures: string[];

  /** The newest update the member can see, as the home page's update cards show it. */
  @ApiProperty({ type: ActionUpdateDto, nullable: true })
  latestUpdate: ActionUpdateDto | null;

  /** The member's own answers, private ones included; null when they haven't completed it. */
  @ApiProperty({ type: "object", additionalProperties: true, nullable: true })
  completedAnswers: Record<string, unknown> | null;

  constructor(input: ActionCardInput) {
    const { action, latestUpdate, participantPictures } = input;
    this.actionId = action.id;
    this.name = action.name;
    this.image = action.image === null ? null : getImageSource(action.image);
    this.usersCompleted = action.usersCompleted;
    this.startedAt = input.startedAt;
    this.participantPictures = participantPictures.map(getImageSource);
    this.latestUpdate = latestUpdate
      ? new ActionUpdateDto({
          actionUpdate: latestUpdate,
          participantPictures: [...participantPictures],
        })
      : null;
    this.completedAnswers = input.completedAnswers ?? null;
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

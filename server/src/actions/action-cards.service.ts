import { ActionActivityType } from "@alliance/common/actionActivity";
import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";
import { newestPerAction, standingCompletions } from "./action-cards";
import { publishedActionUpdateWhere } from "./action-update-visibility";
import { ActionUpdatesService } from "./action-updates.service";
import { ActionVisibilityService } from "./action-visibility.service";
import { ActivityOutputService } from "./activity-output.service";
import { ActionCardDto } from "./dto/action-card.dto";
import { ActionActivity } from "./entities/action-activity.entity";
import { ActionUpdate } from "./entities/action-update.entity";
import { Action } from "./entities/action.entity";
import { KoraActionOutputService } from "./kora-action-output.service";

@Injectable()
export class ActionCardsService {
  constructor(
    @InjectRepository(Action)
    private readonly actionRepository: Repository<Action>,
    @InjectRepository(ActionUpdate)
    private readonly actionUpdateRepository: Repository<ActionUpdate>,
    @InjectRepository(ActionActivity)
    private readonly activityRepository: Repository<ActionActivity>,
    private readonly actionVisibility: ActionVisibilityService,
    private readonly actionUpdates: ActionUpdatesService,
    private readonly activityOutput: ActivityOutputService,
    private readonly koraOutput: KoraActionOutputService,
  ) {}

  /** Cards for the actions the member can see, in the order asked for. */
  async cardsForUser(params: {
    userId: number;
    actionIds: number[];
  }): Promise<ActionCardDto[]> {
    const { userId } = params;
    const visible = await this.actionVisibility.visibleActionIdsForUser({
      actionIds: params.actionIds,
      userId,
    });
    const actionIds = [...visible];
    if (actionIds.length === 0) return [];
    const [actions, updates, pictures, decisions] = await Promise.all([
      this.actionRepository.find({
        select: { id: true, name: true, image: true, usersCompleted: true },
        where: { id: In(actionIds) },
      }),
      this.actionUpdateRepository.find({
        where: {
          ...publishedActionUpdateWhere(new Date()),
          action: { id: In(actionIds) },
        },
        relations: { action: true, schemaSnapshot: true },
        order: { date: "DESC", id: "DESC" },
      }),
      this.actionUpdates.participantPicturesByAction(actionIds),
      this.activityRepository.find({
        where: {
          userId,
          actionId: In(actionIds),
          type: In([
            ActionActivityType.USER_COMPLETED,
            ActionActivityType.USER_WONT_COMPLETE,
          ]),
        },
        relations: { taskFormResponse: { formSnapshot: true } },
        order: { createdAt: "DESC", id: "DESC" },
      }),
    ]);
    const completions = standingCompletions(decisions);
    const koraOutputs = await this.koraOutput.outputs({
      activities: [...completions.values()],
      ownView: true,
    });
    const latestUpdates = newestPerAction(updates);
    const byId = new Map(actions.map((action) => [action.id, action]));
    return params.actionIds.flatMap((actionId) => {
      const action = byId.get(actionId);
      if (!action) return [];
      const completion = completions.get(actionId);
      return [
        new ActionCardDto({
          action,
          latestUpdate: latestUpdates.get(actionId),
          participantPictures: pictures.get(actionId) ?? [],
          contribution:
            completion &&
            (koraOutputs.get(completion.id) ??
              this.activityOutput.buildOutputFormResponse(completion, {
                ownView: true,
              })),
        }),
      ];
    });
  }
}

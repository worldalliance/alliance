import { hasTakenEffect } from "@alliance/common/actionEvent";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { softDeleteCascade } from "src/datasources/soft-delete";
import type { EntityManager, Repository } from "typeorm";
import { ActionParticipantsService } from "./action-participants.service";
import { ActionsService } from "./actions.service";
import { ActionEvent } from "./entities/action-event.entity";
import {
  Action,
  ActionAvailability,
  parseAction,
  type ParsedAction,
} from "./entities/action.entity";
import {
  NEW_MEMBER_SEQUENCE_ID,
  NewMemberSequence,
} from "./entities/new-member-sequence.entity";
import { GeneralUpdatesService } from "./general-updates.service";

const ACTION_GONE = "Action not found";

@Injectable()
export class ActionAvailabilityService {
  constructor(
    @InjectRepository(Action)
    private readonly actionRepository: Repository<Action>,
    private readonly actionsService: ActionsService,
    private readonly participants: ActionParticipantsService,
    private readonly generalUpdates: GeneralUpdatesService,
  ) {}

  /**
   * Making an action always-on removes its deadline and every later event
   * and takes it out of its weekly suite, so it stays open with no deadline
   * and no week requires it.
   */
  async setAvailability(params: {
    actionId: number;
    availability: ActionAvailability;
    userId: number;
  }): Promise<ParsedAction> {
    const { actionId, availability, userId } = params;
    const leftSuiteId = await this.actionRepository.manager.transaction(
      async (em) => {
        const action = await lockAction(em, actionId);
        if (action.availability === availability) return null;
        switch (availability) {
          case ActionAvailability.AlwaysOn:
            return makeAlwaysOn(em, action);
          case ActionAvailability.Weekly:
            await makeWeekly(em, action);
            return null;
          default:
            throw new Error(
              `unknown availability: ${availability satisfies never}`,
            );
        }
      },
    );
    await this.participants.reloadUsersJoinedForAction(actionId);
    if (leftSuiteId !== null) {
      await this.generalUpdates.syncGeneralUpdateDatesForSuites([leftSuiteId]);
    }
    return this.actionsService.findOneOrFail({ id: actionId, userId });
  }

  /** Puts a launched always-on action back in the queue of every member who did it before now. */
  async relaunch(params: {
    actionId: number;
    userId: number;
    now: Date;
  }): Promise<ParsedAction> {
    const { actionId, userId, now } = params;
    await this.actionRepository.manager.transaction(async (em) => {
      const action = await lockAction(em, actionId);
      if (action.availability !== ActionAvailability.AlwaysOn) {
        throw new BadRequestException(
          "Only an always-on task can be relaunched",
        );
      }
      const { event } = action.memberActionPhase;
      if (!event || !hasTakenEffect(event.date, now)) {
        throw new BadRequestException(
          "This task hasn't launched yet, so it can't be relaunched",
        );
      }
      await em.update(Action, actionId, {
        relaunchedAt: [...action.relaunchedAt, now],
      });
    });
    return this.actionsService.findOneOrFail({ id: actionId, userId });
  }
}

/** The action, locked against concurrent availability changes and sequence picks, with its events. */
async function lockAction(
  em: EntityManager,
  actionId: number,
): Promise<ParsedAction> {
  const locked = await em.findOne(Action, {
    where: { id: actionId },
    lock: { mode: "pessimistic_write" },
  });
  if (!locked) throw new NotFoundException(ACTION_GONE);
  const action = await em.findOneOrFail(Action, {
    where: { id: actionId },
    relations: { events: true, suite: true },
  });
  return parseAction(action);
}

async function makeAlwaysOn(
  em: EntityManager,
  action: ParsedAction,
): Promise<number | null> {
  if (action.onboarding) {
    throw new BadRequestException(
      "Onboarding tasks already stay open to new members",
    );
  }
  const { event } = action.memberActionPhase;
  if (!event) {
    throw new BadRequestException(
      "Give the task a members-taking-action event before making it always-on",
    );
  }
  const laterEventIds = (action.events ?? [])
    .filter((later) => later.date > event.date)
    .map((later) => later.id);
  if (laterEventIds.length > 0) {
    await softDeleteCascade(em, { target: ActionEvent, ids: laterEventIds });
  }
  await em.update(Action, action.id, {
    availability: ActionAvailability.AlwaysOn,
    suite: null,
  });
  return action.suite?.id ?? null;
}

async function makeWeekly(em: EntityManager, action: Pick<Action, "id">) {
  const picked = await em.exists(NewMemberSequence, {
    where: [
      { id: NEW_MEMBER_SEQUENCE_ID, firstActionId: action.id },
      { id: NEW_MEMBER_SEQUENCE_ID, secondActionId: action.id },
    ],
  });
  if (picked) {
    throw new BadRequestException(
      "This task is one of new members' first tasks; pick another before making it weekly",
    );
  }
  await em.update(Action, action.id, {
    availability: ActionAvailability.Weekly,
  });
}

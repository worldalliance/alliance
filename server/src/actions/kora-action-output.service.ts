import { ActionActivityType } from "@alliance/common/actionActivity";
import { publicDisplayName } from "@alliance/common/displayName";
import { KoraReviewStatus } from "@alliance/common/kora";
import { Injectable, NotFoundException } from "@nestjs/common";
import { KoraAssignmentTranscript } from "src/kora/entities/kora-assignment-transcript.entity";
import type { ParsedFormResponse } from "src/tasks/entities/formresponse.entity";
import { DataSource, IsNull, Not } from "typeorm";
import {
  ActionActivity,
  loadedActionActivityUser,
} from "./entities/action-activity.entity";
import { koraOutputResponse, koraOutputSentence } from "./kora-action-output";

export type KoraActionOutput = {
  output: ParsedFormResponse | null;
  sharePublicly: boolean;
};

const pairKey = (actionId: number, userId: number) => `${actionId}:${userId}`;

@Injectable()
export class KoraActionOutputService {
  constructor(private readonly dataSource: DataSource) {}

  /**
   * Outputs of the Kora review completions among `activities`, by activity id,
   * leaving out those their member keeps private unless `ownView`. Each
   * activity's user must be loaded.
   */
  async outputs(params: {
    activities: ActionActivity[];
    ownView: boolean;
  }): Promise<Map<number, ParsedFormResponse>> {
    const shown = params.activities.filter(
      (activity) =>
        activity.koraOutputPublic === true ||
        (params.ownView && activity.koraOutputPublic === false),
    );
    if (shown.length === 0) return new Map();
    const rated = await this.dataSource
      .getRepository(KoraAssignmentTranscript)
      .createQueryBuilder("held")
      .innerJoin("held.assignment", "assignment")
      .innerJoin("assignment.reviewer", "reviewer")
      .innerJoin("held.transcript", "transcript")
      .select([
        `assignment.actionId AS "actionId"`,
        `reviewer.userId AS "userId"`,
        `transcript.category AS "category"`,
      ])
      .where("held.status = :done", { done: KoraReviewStatus.Done })
      .andWhere("assignment.actionId IN (:...actionIds)", {
        actionIds: [...new Set(shown.map((a) => a.actionId))],
      })
      .andWhere("reviewer.userId IN (:...userIds)", {
        userIds: [...new Set(shown.map((a) => a.userId))],
      })
      .getRawMany<{ actionId: number; userId: number; category: string }>();

    const categories = new Map<string, string[]>();
    for (const row of rated) {
      const key = pairKey(row.actionId, row.userId);
      categories.set(key, [...(categories.get(key) ?? []), row.category]);
    }
    const outputs = new Map<number, ParsedFormResponse>();
    for (const activity of shown) {
      const sentence = koraOutputSentence({
        name: publicDisplayName(loadedActionActivityUser(activity)),
        ratedCategories:
          categories.get(pairKey(activity.actionId, activity.userId)) ?? [],
      });
      if (sentence !== null) {
        outputs.set(activity.id, koraOutputResponse(sentence));
      }
    }
    return outputs;
  }

  /** The member's own output for a Kora review action they completed, shown whether or not they share it. */
  async forMember(params: {
    actionId: number;
    userId: number;
  }): Promise<KoraActionOutput> {
    const completion = await this.completion(params);
    const outputs = await this.outputs({
      activities: [completion],
      ownView: true,
    });
    return {
      output: outputs.get(completion.id) ?? null,
      sharePublicly: completion.koraOutputPublic === true,
    };
  }

  async setSharePublicly(params: {
    actionId: number;
    userId: number;
    sharePublicly: boolean;
  }): Promise<KoraActionOutput> {
    const completion = await this.completion(params);
    await this.dataSource
      .getRepository(ActionActivity)
      .update(
        { id: completion.id },
        { koraOutputPublic: params.sharePublicly },
      );
    return this.forMember(params);
  }

  private async completion(params: {
    actionId: number;
    userId: number;
  }): Promise<ActionActivity> {
    const completion = await this.dataSource
      .getRepository(ActionActivity)
      .findOne({
        where: {
          actionId: params.actionId,
          userId: params.userId,
          type: ActionActivityType.USER_COMPLETED,
          koraOutputPublic: Not(IsNull()),
        },
        relations: { user: true },
      });
    if (!completion) {
      throw new NotFoundException("You haven't completed this Kora review");
    }
    return completion;
  }
}

import { ActionActivityType } from "@alliance/common/actionActivity";
import { ANONYMOUS_DISPLAY_NAME } from "@alliance/common/displayName";
import { KoraShareChoice } from "@alliance/common/kora";
import { Injectable, NotFoundException } from "@nestjs/common";
import { EditableContent } from "src/forum/entities/editablecontent.entity";
import { KoraAssignmentTranscript } from "src/kora/entities/kora-assignment-transcript.entity";
import { KoraAssignment } from "src/kora/entities/kora-assignment.entity";
import { KoraReviewer } from "src/kora/entities/kora-reviewer.entity";
import { lockReviewer } from "src/kora/kora-review.service";
import {
  firstNameLastInitial,
  type KoraReviewedConversation,
  koraShareStatement,
  reviewedConversations,
} from "src/kora/kora-share-statement";
import { storedTranscript } from "src/kora/kora-upload";
import { User } from "src/user/entities/user.entity";
import { DataSource, type EntityManager, IsNull, Not } from "typeorm";
import { ActionActivity } from "./entities/action-activity.entity";

export type KoraSharingChoice = Exclude<KoraShareChoice, KoraShareChoice.None>;

export type KoraShare = {
  choice: KoraShareChoice;
  sharedStatement: string | null;
  sharedAt: Date | null;
  previews: Record<KoraSharingChoice, string>;
};

export type KoraSharedItem = {
  actionId: number;
  actionName: string;
  statement: string;
  sharedAt: Date;
};

type Offer = {
  assignment: KoraAssignment;
  name: string;
  conversations: KoraReviewedConversation[];
};

/**
 * Lets a member who finished a Kora review action tell other members they took part, as the body of the completion
 * card the action already posts to the feed.
 */
@Injectable()
export class KoraShareService {
  constructor(private readonly dataSource: DataSource) {}

  /** Null when there's nothing to share: no finished assignment for the action, or no conversation reviewed in it. */
  async forAction(params: {
    userId: number;
    actionId: number;
  }): Promise<KoraShare | null> {
    const offer = await this.offer(this.dataSource.manager, params);
    return offer && shareOf(offer, offer.assignment);
  }

  async choose(params: {
    userId: number;
    actionId: number;
    choice: KoraShareChoice;
  }): Promise<KoraShare> {
    const { userId, actionId, choice } = params;
    return this.dataSource.transaction(async (manager) => {
      const offer = await this.offer(manager, params, { lock: true });
      if (!offer) throw new NotFoundException("There is no review to share");
      const activity = await manager.findOne(ActionActivity, {
        where: { actionId, userId, type: ActionActivityType.USER_COMPLETED },
        relations: { editableContent: true },
      });
      if (!activity) {
        throw new NotFoundException("This action isn't completed yet");
      }
      const { assignment } = offer;
      const alreadyShared =
        choice === assignment.shareChoice && assignment.sharedAt !== null;
      const shared = alreadyShared
        ? {
            shareChoice: assignment.shareChoice,
            sharedStatement: assignment.sharedStatement,
            sharedAt: assignment.sharedAt,
          }
        : {
            shareChoice: choice,
            sharedStatement: koraShareStatement({ ...offer, choice }),
            sharedAt: choice === KoraShareChoice.None ? null : new Date(),
          };
      await manager.update(KoraAssignment, { id: assignment.id }, shared);
      await setCardBody(manager, {
        activity,
        body: shared.sharedStatement ?? "",
      });
      return shareOf(offer, shared);
    });
  }

  async sharedBy(userId: number): Promise<KoraSharedItem[]> {
    const assignments = await this.dataSource.manager.find(KoraAssignment, {
      where: {
        reviewer: { userId },
        shareChoice: Not(KoraShareChoice.None),
        actionId: Not(IsNull()),
      },
      relations: { action: true },
      order: { sharedAt: "DESC" },
    });
    return assignments.flatMap((a) =>
      a.action && a.sharedStatement && a.sharedAt
        ? [
            {
              actionId: a.action.id,
              actionName: a.action.name,
              statement: a.sharedStatement,
              sharedAt: a.sharedAt,
            },
          ]
        : [],
    );
  }

  private async offer(
    manager: EntityManager,
    params: { userId: number; actionId: number },
    options: { lock: boolean } = { lock: false },
  ): Promise<Offer | null> {
    const reviewer = await manager.findOneBy(KoraReviewer, {
      userId: params.userId,
    });
    if (!reviewer) return null;
    if (options.lock) await lockReviewer(manager, reviewer.id);
    const assignment = await manager.findOneBy(KoraAssignment, {
      reviewerId: reviewer.id,
      actionId: params.actionId,
      completedAt: Not(IsNull()),
    });
    if (!assignment) return null;
    const [rows, user] = await Promise.all([
      manager.find(KoraAssignmentTranscript, {
        where: { assignmentId: assignment.id },
        relations: { transcript: true },
        order: { position: "ASC" },
      }),
      manager.findOneByOrFail(User, { id: params.userId }),
    ]);
    const conversations = reviewedConversations(
      rows.map((row) => {
        if (!row.transcript) {
          throw new Error(`transcript ${row.transcriptId} not loaded`);
        }
        const { childAge, category } = storedTranscript(row.transcript);
        return { status: row.status, conversation: { childAge, category } };
      }),
    );
    if (conversations.length === 0) return null;
    return {
      assignment,
      name: user.anonymous
        ? ANONYMOUS_DISPLAY_NAME
        : firstNameLastInitial(user.name),
      conversations,
    };
  }
}

function shareOf(
  offer: Offer,
  shared: Pick<KoraAssignment, "shareChoice" | "sharedStatement" | "sharedAt">,
): KoraShare {
  const preview = (choice: KoraSharingChoice) =>
    koraShareStatement({ ...offer, choice }) ?? "";
  return {
    choice: shared.shareChoice,
    sharedStatement: shared.sharedStatement,
    sharedAt: shared.sharedAt,
    previews: {
      [KoraShareChoice.Ages]: preview(KoraShareChoice.Ages),
      [KoraShareChoice.Topics]: preview(KoraShareChoice.Topics),
      [KoraShareChoice.Bench]: preview(KoraShareChoice.Bench),
    },
  };
}

async function setCardBody(
  manager: EntityManager,
  params: { activity: ActionActivity; body: string },
): Promise<void> {
  const { activity, body } = params;
  if (activity.editableContent) {
    await manager.update(
      EditableContent,
      { id: activity.editableContent.id },
      { body },
    );
    return;
  }
  if (!body) return;
  const content = await manager.save(EditableContent, {
    body,
    attachments: [],
  });
  await manager.update(
    ActionActivity,
    { id: activity.id },
    { editableContent: { id: content.id } },
  );
}

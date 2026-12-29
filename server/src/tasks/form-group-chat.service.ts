import { chosenGroups } from "@alliance/common/community";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Community } from "src/community/entities/community.entity";
import { CommunityConversationService } from "src/messaging/community-conversation.service";
import { MessageService } from "src/messaging/message.service";
import { LessThan, Repository } from "typeorm";
import { FormResponse } from "./entities/formresponse.entity";
import { groupChatPosts, unpostedGroupChatPosts } from "./form-group-chat";
import type { GroupChatDestinationDto } from "./form.dto";

@Injectable()
export class FormGroupChatService {
  private readonly logger = new Logger(FormGroupChatService.name);

  constructor(
    @InjectRepository(FormResponse)
    private readonly formResponseRepository: Repository<FormResponse>,
    @InjectRepository(Community)
    private readonly communityRepository: Repository<Community>,
    private readonly communityConversations: CommunityConversationService,
    private readonly messages: MessageService,
  ) {}

  /**
   * Posts a saved response's group-chat answers to the groups the member chose
   * for each, or their earliest created one where they chose none. The response
   * is already saved, so a failure is logged rather than failing the
   * submission.
   */
  async postAnswers(params: {
    userId: number;
    responseId: number;
    formId: number;
    schema: FormSchema;
    answers: Readonly<Record<string, unknown>>;
    destinations: readonly GroupChatDestinationDto[] | undefined;
  }): Promise<void> {
    const { userId, responseId, formId } = params;
    const posts = groupChatPosts(params);
    if (posts.length === 0) return;
    try {
      const [earlier, groups] = await Promise.all([
        this.formResponseRepository.find({
          select: { id: true, answers: true },
          where: { formId, user: { id: userId }, id: LessThan(responseId) },
        }),
        this.communityRepository.find({
          select: { id: true, createdAt: true },
          where: { users: { id: userId } },
        }),
      ]);
      const unposted = unpostedGroupChatPosts({
        posts,
        earlierAnswers: earlier.map((response) => response.answers),
      });
      if (unposted.length === 0) return;
      if (groups.length === 0) {
        this.logger.warn(
          `User ${userId} answered a group-chat question on form ${formId} but is in no group`,
        );
        return;
      }
      for (const { fieldId, body } of unposted) {
        const chosen = params.destinations?.find(
          (destination) => destination.fieldId === fieldId,
        );
        const targets = chosenGroups(groups, chosen?.communityIds ?? null);
        for (const { id } of targets) {
          await this.post({ userId, responseId, communityId: id, body });
        }
      }
    } catch (error) {
      this.logFailure({ userId, responseId, error });
    }
  }

  /** One group's failure leaves the member's other groups to be posted to. */
  private async post(params: {
    userId: number;
    responseId: number;
    communityId: number;
    body: string;
  }): Promise<void> {
    const { userId, responseId, communityId, body } = params;
    try {
      const conversation =
        await this.communityConversations.syncCommunityConversationMembers(
          communityId,
        );
      await this.messages.sendMessage(userId, {
        conversationId: conversation.id,
        body,
      });
    } catch (error) {
      this.logFailure({ userId, responseId, error });
    }
  }

  private logFailure(params: {
    userId: number;
    responseId: number;
    error: unknown;
  }): void {
    const { userId, responseId, error } = params;
    this.logger.error(
      `Failed to post response ${responseId}'s answers to user ${userId}'s group chat`,
      error instanceof Error ? error.stack : String(error),
    );
  }
}

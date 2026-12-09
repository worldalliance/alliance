import type { ActionVisibilityService } from "src/actions/action-visibility.service";
import { Action, parseAction } from "src/actions/entities/action.entity";
import { assertNotInStaffPreview } from "src/actions/staff-preview";
import type { EntityManager } from "typeorm";
import { CommentParentObject, type Comment } from "./entities/comment.entity";

/** Refuses a comment, or a like on one, under an action the user only previews: staff preview, or author preview. */
export async function assertCommentParentNotInPreview(
  manager: EntityManager,
  params: {
    parent: Pick<Comment, "parentObjectType" | "parentObjectId">;
    userId: number;
    visibility: ActionVisibilityService;
  },
): Promise<void> {
  const { parent, userId, visibility } = params;
  let action: Action | null;
  switch (parent.parentObjectType) {
    case CommentParentObject.Post:
      return;
    case CommentParentObject.Action:
      action = await manager.findOne(Action, {
        where: { id: parent.parentObjectId },
        relations: { events: true },
      });
      break;
    case CommentParentObject.Activity:
      action = await manager.findOne(Action, {
        where: { activities: { id: parent.parentObjectId } },
        relations: { events: true },
      });
      break;
    default:
      throw new Error(
        `unknown comment parent: ${parent.parentObjectType satisfies never}`,
      );
  }
  if (action) {
    assertNotInStaffPreview(action);
    await visibility.assertNotInAuthorPreview({
      action: parseAction(action),
      userId,
    });
  }
}

import { type EntityManager, IsNull } from "typeorm";
import { User } from "./entities/user.entity";

/**
 * Locks a new leader's personal link to their group. A link already locked
 * stays where it is, so leading another group never moves it.
 */
export async function lockPersonalLink(
  manager: EntityManager,
  params: { leaderId: number; communityId: number },
): Promise<void> {
  await manager.update(
    User,
    {
      id: params.leaderId,
      deletedAt: IsNull(),
      inviteCommunityId: IsNull(),
    },
    { inviteCommunityId: params.communityId },
  );
}

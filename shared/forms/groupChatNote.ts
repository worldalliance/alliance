import { earliestCreatedGroup } from "@alliance/common/community";
import { useMyCommunities } from "../lib/useMyCommunities";

export const NO_GROUP_CHAT_NOTE =
  "You're not in a group, so this won't be sent to a group chat.";

export const groupChatNote = (groupName: string): string =>
  `Sent to your group chat, ${groupName}, when you submit.`;

/**
 * Where a group-chat question's answer goes. Null while the member's groups
 * load, or when they fail to, as for a guest.
 */
export function useGroupChatNote(): string | null {
  const { communities, isLoading, isError } = useMyCommunities();
  if (isLoading || isError) return null;
  const group = earliestCreatedGroup(communities);
  return group ? groupChatNote(group.name) : NO_GROUP_CHAT_NOTE;
}

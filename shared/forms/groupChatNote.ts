import type { GroupChatPicker } from "./groupChatPicks";

export const NO_GROUP_CHAT_NOTE =
  "You're not in a group, so this won't be sent to a group chat.";
export const PICK_A_GROUP_NOTE = "Pick a group, or this won't be sent.";

/** Where a group-chat question's answer goes, for the groups now picked. */
export function groupChatNote({ groups }: GroupChatPicker): string {
  if (groups.length === 0) return NO_GROUP_CHAT_NOTE;
  const names = groups.filter(({ picked }) => picked).map(({ name }) => name);
  switch (names.length) {
    case 0:
      return PICK_A_GROUP_NOTE;
    case 1:
      return `Sent to your group chat, ${names[0]}, when you submit.`;
    default:
      return `Sent to ${names.length} group chats when you submit.`;
  }
}

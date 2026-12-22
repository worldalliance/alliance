import { RadioDisplay } from "@alliance/common/forms/action-cards";
import type { AnyField, FieldKind } from "@alliance/common/forms/form-schema";

/** A question added already set up for a purpose, from the add picker. */
export enum ElementPreset {
  UpdateCards = "update-cards",
  GroupChatMessage = "group-chat-message",
}

export const PRESETS: Record<
  ElementPreset,
  {
    name: string;
    kind: FieldKind;
    /** More words the picker's search finds it by. */
    keywords: string[];
    create: (id: string) => AnyField;
  }
> = {
  [ElementPreset.UpdateCards]: {
    name: "Update cards",
    kind: "radio",
    keywords: ["project", "favorite", "action cards", "carousel"],
    create: (id) => ({
      id,
      type: "input",
      kind: "radio",
      label: "Pick your favorite project",
      required: false,
      display: RadioDisplay.ActionCards,
      showContributions: true,
      favoriteButton: true,
      options: [{ label: "", value: "" }],
    }),
  },
  [ElementPreset.GroupChatMessage]: {
    name: "Group chat message",
    kind: "textarea",
    keywords: ["post", "group chat", "message"],
    create: (id) => ({
      id,
      type: "input",
      kind: "textarea",
      label: "Share a message with your group",
      required: false,
      rows: 3,
      postToGroupChat: true,
    }),
  },
};

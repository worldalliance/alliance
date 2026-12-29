import type { PickStorage } from "@alliance/shared/forms/groupChatPicks";

/** `localStorage`, looked up only when used, since a form can render on the server. */
export const deviceStorage: PickStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
};

/**
 * Whether an action may have share links: only one whose page opens to people
 * who aren't members. A public-only page opens to anyone with its link,
 * whatever its visibility mode.
 */
export function isActionShareable(action: {
  visibilityMode: string;
  publicOnly: boolean;
}): boolean {
  return action.visibilityMode === "public" || action.publicOnly;
}

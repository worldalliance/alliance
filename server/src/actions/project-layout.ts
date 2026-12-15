/**
 * The release switch for project pages. Staff always get the project layout;
 * members and signed-out visitors get it once this is on. Turning it on is a
 * release step the owner approves once web, mobile and admin are done.
 */
export const PROJECT_LAYOUT_FOR_MEMBERS = false;

export function getsProjectLayout(params: {
  viewer: { admin: boolean } | null;
  forMembers: boolean;
}): boolean {
  return params.forMembers || params.viewer?.admin === true;
}

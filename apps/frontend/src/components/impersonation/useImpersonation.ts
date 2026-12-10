import { R, type Result } from "@alliance/common/result";
import { impersonationStop } from "@alliance/shared/client";
import { getAdminUrl } from "../../lib/config";

/** The status of a stop or switch refused because another tab has changed the
 * session since this page loaded. */
export const SESSION_CHANGED = 409;

/** Ends the impersonation of `memberId`. Answers where to go next: their page
 * in the admin panel, or sign-in when the admin can't be signed back in. */
export async function stopImpersonating(
  memberId: number,
): Promise<Result<string, unknown>> {
  return R.map(
    await R.fromPromise(
      impersonationStop({ body: { viewedId: memberId }, throwOnError: true }),
      (error: unknown) => error,
    ),
    ({ data }) =>
      data.restored ? `${getAdminUrl()}/members/${memberId}` : "/login",
  );
}

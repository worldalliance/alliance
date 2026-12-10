import { R, type Result } from "@alliance/common/result";
import {
  authSession,
  impersonationStop,
  type AuthMeResponseDto,
  type UserDto,
} from "@alliance/shared/client";
import {
  sessionHolderSchema,
  thrownStatus,
} from "@alliance/shared/lib/hey-api";
import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { getAdminUrl } from "../../lib/config";

/** The status of a stop or switch refused because another tab has changed the
 * session since this page loaded. */
export const SESSION_CHANGED = 409;

const asThrown = (error: unknown) => error;

/** Ends the impersonation of `memberId`. Answers where to go next: their page
 * in the admin panel, or sign-in when the admin can't be signed back in. */
export async function stopImpersonating(
  memberId: number,
): Promise<Result<string, unknown>> {
  return R.map(
    await R.fromPromise(
      impersonationStop({ body: { viewedId: memberId }, throwOnError: true }),
      asThrown,
    ),
    ({ data }) =>
      data.restored ? `${getAdminUrl()}/members/${memberId}` : "/login",
  );
}

export enum ViewedSession {
  Open = "open",
  Moved = "moved",
  Ended = "ended",
}

export type ImpersonatedPage = {
  member: UserDto;
  session: ViewedSession;
};

/** The member this page was loaded to impersonate, whatever `me` the app loads
 * next, and what has become of their session, which another tab can change. A
 * page whose session has moved stays so, even if it moves back: it may hold
 * what it loaded as someone else. One loaded for the admin's own account holds
 * that from the start, so a member it finds later has moved too. */
export function useImpersonatedPage(
  me: AuthMeResponseDto | undefined,
): ImpersonatedPage | null {
  const [member, setMember] = useState<UserDto | null>(null);
  const [moved, setMoved] = useState(false);
  const viewing = me?.isImpersonation ? me.user : null;
  const isTheirs = !!viewing && viewing.id === (member ?? viewing).id;
  if (isTheirs && viewing !== member) setMember(viewing);
  const checked = useSessionCheck(moved ? null : (member?.id ?? null));
  const movedNow = checked === ViewedSession.Moved || (!!me && !isTheirs);
  if (movedNow && !moved) setMoved(true);
  const session = moved ? ViewedSession.Moved : checked;
  return useMemo(() => member && { member, session }, [member, session]);
}

/** Asks whose session it is each time the admin comes back to the tab. A check
 * that fails leaves the last answer standing. */
function useSessionCheck(memberId: number | null): ViewedSession {
  const queryClient = useQueryClient();
  const { data, error, refetch } = useQuery({
    queryKey: queryKeys.viewedSession(memberId),
    queryFn: async ({ signal }) => {
      const answer = await R.fromPromise(
        authSession({ signal, throwOnError: true }),
        asThrown,
      );
      if (answer.ok) {
        const { userId, isImpersonation } = sessionHolderSchema.parse(
          answer.value.data,
        );
        return isImpersonation && userId === memberId
          ? ViewedSession.Open
          : ViewedSession.Moved;
      }
      if (thrownStatus(answer.error) !== 401) throw answer.error;
      return ViewedSession.Ended;
    },
    enabled: memberId !== null,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (memberId === null) return;
    const returned = async () => {
      if (document.visibilityState === "hidden") return;
      // A check still under way may have been answered before the change, and
      // refetching would join it.
      await queryClient.cancelQueries({
        queryKey: queryKeys.viewedSession(memberId),
      });
      void refetch();
    };
    // Visibility doesn't change between two windows side by side, and focus
    // that lands in an iframe never reaches the window.
    window.addEventListener("focus", returned);
    document.addEventListener("visibilitychange", returned);
    return () => {
      window.removeEventListener("focus", returned);
      document.removeEventListener("visibilitychange", returned);
    };
  }, [queryClient, memberId, refetch]);

  useEffect(() => {
    if (error) console.error("couldn't check whose session this is", error);
  }, [error]);

  return data ?? ViewedSession.Open;
}

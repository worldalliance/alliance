import { R, type Result } from "@alliance/common/result";
import {
  authSession,
  impersonationCandidates,
  impersonationStop,
  impersonationSwitchTo,
  type AuthMeResponseDto,
  type ImpersonationCandidateDto,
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

const DEBOUNCE_MS = 200;

const asThrown = (error: unknown) => error;

/** Whether the server refuses this session, so that only going back to admin
 * can help. */
export const isSessionRefused = (error: unknown): boolean =>
  [401, 403].includes(thrownStatus(error) ?? 0);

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

export async function switchToMember(params: {
  from: number;
  to: number;
}): Promise<Result<void, unknown>> {
  return R.map(
    await R.fromPromise(
      impersonationSwitchTo({
        path: { userId: params.to },
        body: { viewedId: params.from },
        throwOnError: true,
      }),
      asThrown,
    ),
    () => undefined,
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

export type SearchMembers = (params: {
  query: string;
  signal: AbortSignal;
}) => Promise<ImpersonationCandidateDto[]>;

export const searchAsImpersonator: SearchMembers = ({ query, signal }) =>
  impersonationCandidates({
    body: { query },
    signal,
    throwOnError: true,
  }).then(({ data }) => data.candidates);

/** Members matching `query` by name or member number, once it holds still.
 * `results` stays undefined until the server has answered the query as it
 * stands, even for one searched before, so a row from an earlier answer is
 * never offered. */
export function useMemberSearch(query: string, searchMembers: SearchMembers) {
  const trimmed = query.trim();
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const timeout = setTimeout(() => setDebounced(trimmed), DEBOUNCE_MS);
    return () => {
      clearTimeout(timeout);
      // Typing the last query again before the delay is up asks again too.
      setDebounced("");
    };
  }, [trimmed]);

  const search = useQuery({
    queryKey: queryKeys.impersonationCandidates(debounced),
    // Taking the signal drops a search left unanswered, so typing it again
    // can't be given that answer.
    queryFn: ({ signal }) => searchMembers({ query: debounced, signal }),
    enabled: debounced.length > 0,
    gcTime: 0,
    retry: false,
    // A paused offline search would read as one still loading.
    networkMode: "always",
    // Searching again takes the rows away, and focus with them.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const answered =
    trimmed.length > 0 && debounced === trimmed && !search.isFetching;
  return {
    results: answered && !search.isError ? search.data : undefined,
    error: answered ? search.error : null,
    retry: () => void search.refetch(),
  };
}

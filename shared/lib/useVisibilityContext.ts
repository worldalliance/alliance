import type { FormSchema } from "@alliance/common/forms/form-schema";
import {
  emptyUserPropertyPresence,
  type UserPropertyPresence,
} from "@alliance/common/forms/user-properties";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef } from "react";
import { userMyVisibilityContext, userVisibilityContextAdmin } from "../client";
import { schemaNeedsVisibilityContext } from "../formrenderer";
import { previewedMemberId } from "../forms/previewedMemberId";
import { DrawnCopy, useDrawnCopy } from "./drawnCopy";
import { queryKeys } from "./queryKeys";
import { retryUnlessRefused } from "./retryQuery";

export type VisibilityContext = {
  userHasCity: boolean;
  userPropertyHasValue: UserPropertyPresence;
  firstContractSignedAt: string | null;
  completedActionCount: number;
  groupIds: number[];
  reviewedKoraTranscript: boolean;
  isLoading: boolean;
  /** The fetch this mount waited for failed, so the values above are stale or defaults. */
  failed: boolean;
};

/**
 * Whether the visibility context has been fetched *since this mount*, given
 * react-query's last-success and last-failure timestamps (both `0` before the
 * query has ever run).
 *
 * `refetchOnMount: "always"` serves the cached value while the refetch is in
 * flight, and react-query's own `isLoading` is false whenever any cached value
 * exists. Trusting that would render a form gated on `completedActionCount`
 * against the pre-completion count for a round trip and then reshuffle pages
 * underneath the user — the exact case the invalidation on action completion
 * exists to avoid. So the wait is for freshness, not for existence.
 *
 * Deliberately not react-query's `isFetching`: that is also true for the
 * refetch a successful submit triggers, which would blank the form the user is
 * looking at. Comparing against a mount timestamp scopes the wait to the
 * refetch this instance caused.
 *
 * A *failed* refetch counts as settled — fall through to the stale (or
 * default) values rather than spinning forever.
 */
export function hasSettledSinceMount(
  timestamps: { dataUpdatedAt: number; errorUpdatedAt: number },
  mountedAt: number,
): boolean {
  return (
    timestamps.dataUpdatedAt >= mountedAt ||
    timestamps.errorUpdatedAt >= mountedAt
  );
}

/**
 * The viewer's account-derived values consumed by form visibility conditions
 * (`userHasCity`, `userPropertyHasValue`, `firstContractSigned`,
 * `completedActionCount`, `inGroup`, `reviewedKoraTranscript`): the viewer's from
 * `GET /user/myvisibilitycontext`, or, for an admin previewing as a member
 * (`previewUserId`), that member's from `GET /user/:id/visibilitycontext` —
 * the same values the server uses when stripping hidden answers at
 * submission. Only fetches when the schema actually contains such a
 * condition and `enabled` is true (whenever there is someone to read values
 * for: a logged-in viewer or a previewed member);
 * otherwise returns defaults without a request, which match the
 * guest/never-signed evaluation semantics.
 *
 * `isLoading` means "this mount hasn't seen fresh values yet", not react-query's
 * "there is no data" — see `hasSettledSinceMount`. A repeated drawn copy
 * (`DrawnCopy.Repeat`) settles on values already cached instead. Callers gate
 * the whole form on it.
 */
export function useVisibilityContext(
  schema: FormSchema,
  {
    enabled,
    previewUserId,
  }: {
    enabled: boolean;
    previewUserId?: string | number;
  },
): VisibilityContext {
  const acceptsCached = useDrawnCopy() === DrawnCopy.Repeat;
  const needsContext = useMemo(
    () => schemaNeedsVisibilityContext(schema),
    [schema],
  );

  const previewedId = previewedMemberId(previewUserId);
  const { data, dataUpdatedAt, errorUpdatedAt } = useQuery({
    queryKey:
      previewedId === null
        ? queryKeys.myVisibilityContext()
        : queryKeys.userVisibilityContextAdmin(previewedId),
    queryFn: async () => {
      const response =
        previewedId === null
          ? await userMyVisibilityContext()
          : await userVisibilityContextAdmin({ path: { id: previewedId } });
      if (response.error) {
        throw response.error;
      }
      return response.data ?? null;
    },
    enabled: enabled && needsContext,
    refetchOnMount: acceptsCached ? true : "always",
    // Whole form is gated on this, and failure only settles once react-query
    // stops retrying.
    retry: retryUnlessRefused(1),
  });

  const mountedAt = useRef(Date.now()).current;
  // An update at any time counts when cached values are accepted.
  const since = acceptsCached ? 1 : mountedAt;
  const isLoading =
    enabled &&
    needsContext &&
    !hasSettledSinceMount({ dataUpdatedAt, errorUpdatedAt }, since);
  const failed = enabled && needsContext && !isLoading && dataUpdatedAt < since;

  return useMemo(
    () => ({
      userHasCity: data?.userHasCity ?? false,
      userPropertyHasValue:
        data?.userPropertyHasValue ?? emptyUserPropertyPresence(),
      firstContractSignedAt: data?.firstContractSignedAt ?? null,
      completedActionCount: data?.completedActionCount ?? 0,
      groupIds: data?.groupIds ?? [],
      reviewedKoraTranscript: data?.reviewedKoraTranscript ?? false,
      isLoading,
      failed,
    }),
    [data, isLoading, failed],
  );
}

/**
 * Drops the cached visibility context so the next form re-reads it.
 *
 * Call after anything that moves an account-derived value: completing or
 * withdrawing from an action moves `completedActionCount`, and signing a
 * contract sets `firstContractSignedAt`.
 *
 * No-op for guests: the query is disabled without a logged-in user.
 */
export function useInvalidateVisibilityContext(): () => void {
  const queryClient = useQueryClient();
  return useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.myVisibilityContext(),
    });
  }, [queryClient]);
}

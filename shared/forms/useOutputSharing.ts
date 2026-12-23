import { GENERIC_FAILURE } from "@alliance/common/errorMessage";
import type { FormSchema } from "@alliance/common/forms/form-schema";
import { outputFieldIds } from "@alliance/common/forms/output-resolution";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { tasksSetOutputSharing } from "../client/sdk.gen";
import type { FormResponseDto } from "../client/types.gen";
import { queryKeys } from "../lib/queryKeys";
import { publicToggle, type PublicToggle } from "./outputPublicToggle";

export type OutputSharing = {
  toggle: PublicToggle;
  setSharePublicly: (sharePublicly: boolean) => void;
  error: string | null;
};

const isShared = (schema: FormSchema, response: FormResponseDto): boolean =>
  outputFieldIds(schema).some((id) => response.publicAnswers[id] === true);

/**
 * The success screen's one choice to keep the output view from other members,
 * for a form that asks there; null for the rest. Without a saved response, as
 * in a staff preview, the choice is kept only on screen.
 */
export function useOutputSharing(params: {
  schema: FormSchema;
  response: FormResponseDto | null;
}): OutputSharing | null {
  const { schema, response } = params;
  const queryClient = useQueryClient();
  const [unsaved, setUnsaved] = useState(true);
  const share = useMutation({
    mutationFn: (input: { responseId: number; sharePublicly: boolean }) =>
      tasksSetOutputSharing({
        path: { responseId: input.responseId },
        body: { sharePublicly: input.sharePublicly },
        throwOnError: true,
      }).then((result) => result.data),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.activitiesAll(),
      });
      // Only marked stale: a refetch now could replace the open flow.
      void queryClient.invalidateQueries({
        queryKey: ["taskFormResponse"],
        refetchType: "none",
      });
    },
  });
  if (!schema.askSharingOnCompletion) return null;

  const latest = share.data ?? response;
  const sharePublicly = latest
    ? share.isPending
      ? share.variables.sharePublicly
      : isShared(schema, latest)
    : unsaved;
  return {
    toggle: publicToggle(sharePublicly),
    setSharePublicly: (next) => {
      if (!response) setUnsaved(next);
      // Ignored while a change is saving, so two can't land out of order.
      else if (!share.isPending) {
        share.mutate({ responseId: response.id, sharePublicly: next });
      }
    },
    error: share.isError ? GENERIC_FAILURE : null,
  };
}

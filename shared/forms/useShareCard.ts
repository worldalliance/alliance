import type {
  ShareCard,
  ShareCardBackground,
} from "@alliance/common/forms/share-card";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import {
  shareCardsPrepare,
  shareCardsPreview,
  shareCardsShare,
  type SharedCardDto,
} from "../client";

export enum PreviewStatus {
  Loading = "loading",
  Failed = "failed",
  Ready = "ready",
}

export type ShareCardPreview =
  | { status: PreviewStatus.Loading }
  | { status: PreviewStatus.Failed; retry: () => void; retrying: boolean }
  | { status: PreviewStatus.Ready; image: string };

export type ShareCardState = {
  /** The card's first background, the only one offered. */
  background: ShareCardBackground;
  preview: ShareCardPreview;
  /** The card's link, the same each time it is shared. */
  share: () => Promise<SharedCardDto>;
  /** A share has run long enough to show it's working; a quick one doesn't flash a spinner. */
  sharing: boolean;
};

const SHARING_SPINNER_DELAY_MS = 500;

export const SHARE_CARD_LOADING = "Making your card…";
export const SHARE_CARD_FAILED = "Couldn't load your card.";
export const SHARE_FAILED = "Couldn't copy your card's link. Try again.";
export const SHARE_HINT =
  "Copy your link and send it to friends. When they open it, they'll see this card and can join you.";
export const SHARE_HINT_COPIED =
  "Link copied. Paste it into a message or post to share your card.";

/**
 * Has the server get the member's card ready while they fill in the form. One
 * that isn't ready is still drawn after they submit, only slower.
 */
export function usePrepareShareCard(params: {
  shareCard: { formId: number } | null;
  filling: boolean;
}) {
  const formId = params.filling ? params.shareCard?.formId : undefined;
  useEffect(() => {
    if (formId === undefined) return;
    shareCardsPrepare({ body: { formId } }).catch(() => undefined);
  }, [formId]);
}

export function useShareCard(params: {
  formId: number;
  card: ShareCard;
}): ShareCardState {
  const { formId, card } = params;
  const background = card.backgrounds[0];
  const preview = useQuery({
    queryKey: ["shareCardPreview", formId, background.id],
    queryFn: async () =>
      (
        await shareCardsPreview({
          query: { formId, backgroundId: background.id },
          throwOnError: true,
        })
      ).data.image,
    staleTime: Infinity,
  });
  const { mutateAsync, isPending } = useMutation({
    mutationFn: async () =>
      (
        await shareCardsShare({
          body: { formId, backgroundId: background.id },
          throwOnError: true,
        })
      ).data,
  });

  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!isPending) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), SHARING_SPINNER_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isPending]);

  return {
    background,
    preview: preview.data
      ? { status: PreviewStatus.Ready, image: preview.data }
      : preview.isError
        ? {
            status: PreviewStatus.Failed,
            retry: () => void preview.refetch(),
            retrying: preview.isFetching,
          }
        : { status: PreviewStatus.Loading },
    share: () => mutateAsync(),
    sharing: isPending && slow,
  };
}

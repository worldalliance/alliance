import type { VideoConversionDto } from "@alliance/shared/client/types.gen";
import { useQueryClient } from "@tanstack/react-query";
import { type RefObject, useEffect, useRef } from "react";
import { adminRefusalMessage, rowRefusalMessage } from "../lib/adminRefusal";
import {
  invalidateConvertedVideo,
  useDismissVideoConversionAdmin,
  useRetryVideoConversionAdmin,
  useVideoConversionsAdmin,
} from "../lib/useVideoConversions";
import Button, { ButtonVariant } from "../ui/Button";
import { Banner, BannerTone } from "../ui/templates/Banner";
import {
  LOAD_FAILED_FALLBACK,
  RefreshFailedBanner,
} from "../ui/templates/States";
import { useFocusAfterRemoval } from "../ui/useFocusAfterRemoval";

/** Running and failed conversions: every one, or those replacing `videoId`. */
export function VideoConversionNotices({
  videoId,
  inline = false,
  focusFallback,
}: {
  videoId?: number;
  inline?: boolean;
  /** What takes focus once the last notice is dismissed. */
  focusFallback: RefObject<{ focus: () => void } | null>;
}) {
  const queryClient = useQueryClient();
  const list = useVideoConversionsAdmin();
  const shown = (list.data?.conversions ?? []).filter(
    (conversion) => videoId === undefined || conversion.videoId === videoId,
  );

  const running = shown
    .filter((conversion) => conversion.status === "processing")
    .map((conversion) => conversion.id);
  const runningKey = running.join(",");
  const before = useRef<number[]>([]);
  useEffect(() => {
    const now = runningKey === "" ? [] : runningKey.split(",").map(Number);
    const ended = before.current.some((id) => !now.includes(id));
    before.current = now;
    if (ended) void invalidateConvertedVideo(queryClient, videoId ?? null);
  }, [queryClient, runningKey, videoId]);

  const focus = useFocusAfterRemoval({
    ids: shown
      .filter((conversion) => conversion.status === "failed")
      .map((conversion) => conversion.id),
    fallback: focusFallback,
  });
  // Held here, since a notice is gone before its dismissal settles.
  const dismiss = useDismissVideoConversionAdmin();

  return (
    <>
      {/* A video's page says so where its upload form would be. */}
      {list.isLoadingError && videoId === undefined && (
        <Banner
          tone={BannerTone.Danger}
          inline={inline}
          action={
            <Button
              size="small"
              busy={list.isFetching}
              onClick={() => void list.refetch()}
            >
              Try again
            </Button>
          }
        >
          Couldn&apos;t load conversions.{" "}
          {adminRefusalMessage(list.error, LOAD_FAILED_FALLBACK)}
        </Banner>
      )}
      <RefreshFailedBanner things="conversions" query={list} inline={inline} />
      {shown.map((conversion) => {
        switch (conversion.status) {
          case "processing":
            return (
              <Banner key={conversion.id} inline={inline}>
                Converting “{conversion.originalFilename}”.{" "}
                {conversion.videoId === null
                  ? "It's listed here once it's ready."
                  : "The current version plays until it's ready."}
              </Banner>
            );
          case "failed": {
            const dismissing = dismiss.variables === conversion.id;
            return (
              <div
                key={conversion.id}
                className="shrink-0"
                {...focus.row(conversion.id)}
              >
                <FailedConversion
                  conversion={conversion}
                  inline={inline}
                  dismissing={dismissing && dismiss.isPending}
                  dismissError={dismissing ? dismiss.error : null}
                  onDismiss={() =>
                    dismiss.mutate(conversion.id, {
                      onSuccess: focus.removing(conversion.id),
                    })
                  }
                />
              </div>
            );
          }
          case "uploading":
          case "ready":
            return null;
          default:
            conversion.status satisfies never;
            return null;
        }
      })}
    </>
  );
}

function FailedConversion({
  conversion,
  inline,
  dismissing,
  dismissError,
  onDismiss,
}: {
  conversion: VideoConversionDto;
  inline: boolean;
  dismissing: boolean;
  dismissError: Error | null;
  onDismiss: () => void;
}) {
  const retry = useRetryVideoConversionAdmin();
  const name = conversion.originalFilename;
  return (
    <Banner
      tone={BannerTone.Danger}
      inline={inline}
      action={
        <div className="flex gap-2">
          <Button
            size="small"
            aria-label={`Try again: ${name}`}
            busy={retry.isPending}
            onClick={() => retry.mutate(conversion.id)}
          >
            Try again
          </Button>
          <Button
            size="small"
            variant={ButtonVariant.Ghost}
            aria-label={`Dismiss: ${name}`}
            busy={dismissing}
            onClick={onDismiss}
          >
            Dismiss
          </Button>
        </div>
      }
    >
      <p>
        Couldn&apos;t convert “{name}”. {conversion.failureReason}
      </p>
      {retry.isError && (
        <p>{rowRefusalMessage(retry.error, `Couldn't retry “${name}”`)}</p>
      )}
      {dismissError && (
        <p>{rowRefusalMessage(dismissError, `Couldn't dismiss “${name}”`)}</p>
      )}
    </Banner>
  );
}

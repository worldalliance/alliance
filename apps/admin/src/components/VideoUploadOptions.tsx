import type { ReactNode } from "react";
import { useVideoConversionsAdmin } from "../lib/useVideoConversions";
import { Disclosure } from "../ui/Disclosure";
import { Skeleton } from "../ui/Skeleton";
import { ContentState } from "../ui/templates/States";

/**
 * `convert` where this server converts videos, and why not where it doesn't;
 * below it `manual`, which always works, open when it is the only way.
 */
export function VideoUploadOptions({
  convert,
  manual,
}: {
  convert: ReactNode;
  manual: ReactNode;
}) {
  const conversions = useVideoConversionsAdmin();
  const available = conversions.data?.available;
  return (
    <>
      <ContentState
        things="video conversion"
        query={conversions}
        errorTitle="Couldn't check whether videos can be converted here"
        refreshBanner={false}
        skeleton={<Skeleton className="h-40 w-full" />}
      >
        {available ? (
          convert
        ) : (
          <p className="text-fg-muted">
            Converting videos is not available here. Upload files you converted
            yourself.
          </p>
        )}
      </ContentState>
      <Disclosure
        summary="Upload files you converted yourself"
        defaultOpen={available === false || conversions.isLoadingError}
      >
        {manual}
      </Disclosure>
    </>
  );
}

import { useVideoPoster } from "../lib/useVideoPoster";
import Button from "../ui/Button";

/** Makes the video's thumbnail if it has none, and says so while it does. */
export function VideoPosterStatus({ videoId }: { videoId: number }) {
  const poster = useVideoPoster(videoId);
  if (poster.isFetching) {
    return (
      <p role="status" className="text-caption text-fg-muted">
        Preparing the thumbnail…
      </p>
    );
  }
  if (!poster.isError) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role="alert" className="text-danger">
        Couldn&apos;t make a thumbnail for this video. Update cards show a plain
        tile with a play symbol instead.
      </p>
      <Button size="small" onClick={() => void poster.refetch()}>
        Try again
      </Button>
    </div>
  );
}

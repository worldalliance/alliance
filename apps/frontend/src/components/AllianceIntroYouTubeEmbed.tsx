import ReactPlayer from "react-player";

export function YouTubeEmbed({
  videoId,
  title,
}: {
  videoId: string;
  title: string;
}) {
  return (
    <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
      <div className="absolute inset-0">
        <ReactPlayer
          src={`https://www.youtube.com/watch?v=${videoId}`}
          light={`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`}
          playing
          controls
          width="100%"
          height="100%"
          previewTabIndex={0}
          previewAriaLabel={`${title}. Press Enter to load the player.`}
        />
      </div>
    </div>
  );
}

export default function AllianceIntroYouTubeEmbed() {
  return (
    <YouTubeEmbed videoId="fR7Upo0DlYs" title="Alliance introduction video" />
  );
}

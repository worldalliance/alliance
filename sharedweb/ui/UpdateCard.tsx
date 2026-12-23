import { CoverKind, type UpdateCover } from "@alliance/common/update-covers";
import {
  coverImageUrl,
  PLAY_MARKER_VIEW_BOX,
  useUpdateCardContent,
  type UpdateCardData,
} from "@alliance/shared/lib/actionUpdateCard";
import { formatTime } from "@alliance/shared/lib/utils";
import { CardStyle } from "@alliance/shared/styles/card";
import { cn } from "@alliance/shared/styles/util";
import { ArrowRight, ClipboardList, Layers, Play } from "lucide-react";
import { memo, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { getApiUrl } from "../lib/config";
import { AvatarProfile } from "./Avatar";
import Card from "./Card";

function Tile({
  cover,
  large,
  hiddenCount,
  onError,
  className,
}: {
  cover: UpdateCover;
  large: boolean;
  hiddenCount: number;
  onError: (src: string) => void;
  className?: string;
}) {
  const src = coverImageUrl({ cover, apiUrl: getApiUrl() });
  return (
    <div className={cn("relative min-h-0 overflow-hidden", className)}>
      {src === null ? (
        <div
          role="img"
          aria-label={cover.alt}
          className="absolute inset-0 bg-zinc-800"
        />
      ) : (
        <img
          src={src}
          alt={cover.alt}
          loading="lazy"
          onError={() => onError(cover.src)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {hiddenCount > 0 ? (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center bg-black/50 text-lg font-bold text-white"
        >
          +{hiddenCount}
        </span>
      ) : (
        cover.kind === CoverKind.Video && (
          <span
            aria-hidden
            className="absolute inset-0 flex items-center justify-center"
          >
            <Play
              size={large ? 64 : 40}
              viewBox={PLAY_MARKER_VIEW_BOX}
              fill="currentColor"
              className="text-zinc-300 opacity-50"
            />
          </span>
        )
      )}
    </div>
  );
}

const FRAME =
  "@container group relative flex h-full flex-col overflow-hidden rounded-md border border-zinc-200 bg-white";

/**
 * The description, filling whatever height the card's tallest neighbour leaves
 * it, at least five lines, ending in an ellipsis only where that space runs out.
 */
function FillingExcerpt({ text }: { text: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState(5);
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      const line = parseFloat(getComputedStyle(element).lineHeight);
      setLines(Math.max(1, Math.floor(element.clientHeight / line)));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className="relative min-h-[5lh] flex-1 text-sm">
      <p
        className="absolute inset-x-0 top-0 line-clamp-5 text-zinc-600"
        style={{ WebkitLineClamp: lines }}
      >
        {text}
      </p>
    </div>
  );
}

/**
 * A project update's card. With `link` it opens the update's action, as on the
 * home page; without, it is static, for choosing between cards.
 */
export const UpdateCard = memo(function UpdateCard({
  update,
  isNew = false,
  link,
  selected = false,
  contribution = null,
  compact = false,
  dateLabel,
  footerAction,
}: {
  update: UpdateCardData;
  isNew?: boolean;
  link?: { to: string; onOpen: () => void };
  selected?: boolean;
  /** What the viewing member did on the project. */
  contribution?: string | null;
  /** A shorter picture, and the contribution in place of the excerpt, for several cards side by side. */
  compact?: boolean;
  /** Shown on the picture in place of how long ago the update was. */
  dateLabel?: string;
  /** Sits below the participants line, full width. */
  footerAction?: ReactNode;
}) {
  const body = (
    <UpdateCardBody
      update={update}
      isNew={isNew}
      linked={!!link}
      contribution={contribution}
      compact={compact}
      dateLabel={dateLabel}
      footerAction={footerAction}
    />
  );
  if (!link) {
    return (
      <div className={FRAME}>
        {body}
        {selected && (
          // Drawn over the content, so the picture can't cover it and the
          // carousel's edge can't clip it, as an outside ring would be.
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-md border-2 border-green"
          />
        )}
      </div>
    );
  }
  return (
    <Link
      to={link.to}
      onClick={link.onOpen}
      className={cn(FRAME, "hover:bg-zinc-50 hover:border-zinc-300")}
    >
      {body}
    </Link>
  );
});

function UpdateCardBody({
  update,
  isNew,
  linked,
  contribution,
  compact,
  dateLabel,
  footerAction,
}: {
  update: UpdateCardData;
  isNew: boolean;
  linked: boolean;
  contribution: string | null;
  compact: boolean;
  dateLabel: string | undefined;
  footerAction: ReactNode;
}): ReactNode {
  const { tiles, hiddenCount, excerpt, participated, markFailed } =
    useUpdateCardContent(update);
  const pictures = update.participantPictures ?? [];

  return (
    <>
      <div
        className={cn(
          "relative grid w-full shrink-0 grid-rows-1 gap-0.5 overflow-hidden bg-zinc-100",
          compact ? "aspect-2/1" : "aspect-3/2",
          tiles.length === 2 && "grid-cols-2",
          tiles.length >= 3 && "grid-cols-[2fr_1fr] grid-rows-2",
        )}
      >
        {tiles.length === 0 ? (
          <div className="flex size-full items-center justify-center text-zinc-400">
            <ClipboardList size={40} aria-hidden />
          </div>
        ) : (
          tiles.map((cover, position) => (
            <Tile
              key={cover.src}
              cover={cover}
              large={position === 0 && tiles.length !== 2}
              hiddenCount={position === tiles.length - 1 ? hiddenCount : 0}
              onError={markFailed}
              className={cn(
                tiles.length >= 3 && position === 0 && "row-span-2",
              )}
            />
          ))
        )}
        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
          {(dateLabel ?? update.date) && (
            <span className="rounded bg-white/90 px-2 py-0.5 text-sm font-semibold text-zinc-700 shadow-xs backdrop-blur-sm">
              {dateLabel ??
                (update.date &&
                  formatTime(new Date(update.date), { addSuffix: true }))}
            </span>
          )}
          {isNew && (
            <span className="rounded bg-green px-2 py-0.5 text-sm font-semibold text-white">
              New
            </span>
          )}
        </div>
      </div>
      <div
        className={cn(
          "flex flex-1 flex-col p-4",
          compact ? "gap-1.5" : "gap-2",
        )}
      >
        <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-zinc-500">
          <Layers size={16} className="shrink-0" aria-hidden />
          <span className="truncate">{update.actionName}</span>
        </p>
        <p
          className={cn(
            "line-clamp-2 font-semibold leading-snug text-zinc-900",
            compact ? "text-base" : "text-lg",
            linked && "group-hover:underline",
          )}
        >
          {update.title}
        </p>
        {excerpt &&
          !(compact && contribution) &&
          (compact ? (
            <FillingExcerpt text={excerpt} />
          ) : (
            <p className="line-clamp-3 text-zinc-600">{excerpt}</p>
          ))}
        {contribution && (
          <Card style={CardStyle.LightGrey} className="mt-1 p-3">
            <p className="line-clamp-4 text-zinc-900">{contribution}</p>
          </Card>
        )}
        <div className="mt-auto flex items-center gap-2 pt-3">
          {participated && (
            <p className="flex min-w-0 flex-1 items-center gap-1.5 text-sm text-zinc-500">
              {pictures.length > 0 && (
                <span
                  aria-hidden
                  className={cn(
                    "flex shrink-0 items-center -space-x-4",
                    !compact && "@max-[20rem]:hidden",
                  )}
                >
                  {pictures.map((picture) => (
                    <span key={picture} className="rounded ring-2 ring-white">
                      <AvatarProfile pfp={picture} size="small" alt="" />
                    </span>
                  ))}
                </span>
              )}
              <span className="truncate">{participated}</span>
            </p>
          )}
          {linked && (
            <span className="ml-auto flex shrink-0 items-center gap-1 text-sm font-semibold text-zinc-900">
              <ArrowRight size={16} aria-hidden />
            </span>
          )}
        </div>
        {footerAction && <div className="mt-3">{footerAction}</div>}
      </div>
    </>
  );
}

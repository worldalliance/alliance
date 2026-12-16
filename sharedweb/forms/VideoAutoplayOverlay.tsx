import {
  AUTOPLAY_COUNTDOWN_S,
  autoplayLabels,
} from "@alliance/shared/lib/useVideoAutoplay";
import { VolumeX } from "lucide-react";
import { useLayoutEffect, useRef } from "react";

const RING_RADIUS = 28;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const BUTTON =
  "rounded text-sm font-semibold focus:outline-hidden focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black";

// On phones the `before` box brings the 36 px buttons up to a 44 px touch target.
const COUNTDOWN_BUTTON =
  "relative min-h-9 px-6 before:absolute before:inset-x-0 before:-inset-y-1 sm:min-h-11 sm:px-4 sm:before:hidden";

export function AutoplayCountdown({
  secondsLeft,
  onPlayNow,
  onCancel,
  returnFocusTo,
}: {
  secondsLeft: number;
  onPlayNow: () => void;
  onCancel: () => void;
  /** Takes the focus when the countdown goes while one of its buttons has it. */
  returnFocusTo: HTMLElement | null;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    return () => {
      if (root?.contains(document.activeElement)) {
        returnFocusTo?.focus({ preventScroll: true });
      }
    };
  }, [returnFocusTo]);

  return (
    <div
      ref={rootRef}
      className="pointer-events-none absolute inset-0 flex items-start justify-center pt-2 sm:items-center sm:pt-0"
    >
      <div className="pointer-events-auto flex items-center gap-2 rounded-lg bg-black/80 p-1.5 text-white sm:flex-col sm:gap-3 sm:p-4">
        <p role="status" className="sr-only">
          {autoplayLabels.announcement}
        </p>
        <div aria-hidden className="relative size-9 shrink-0 sm:size-16">
          <svg viewBox="0 0 64 64" className="size-full -rotate-90">
            <circle
              cx="32"
              cy="32"
              r={RING_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="4"
              strokeDasharray={RING_LENGTH}
            >
              <animate
                attributeName="stroke-dashoffset"
                from="0"
                to={RING_LENGTH}
                dur={`${AUTOPLAY_COUNTDOWN_S}s`}
                fill="freeze"
              />
            </circle>
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-semibold sm:text-2xl tabular-nums">
            {secondsLeft}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onPlayNow}
            className={`${BUTTON} ${COUNTDOWN_BUTTON} bg-white text-black hover:bg-zinc-200`}
          >
            {autoplayLabels.playNow}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className={`${BUTTON} ${COUNTDOWN_BUTTON} border border-white hover:bg-white/20`}
          >
            {autoplayLabels.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function UnmuteButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${BUTTON} min-h-11 px-4 absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-2 bg-black/80 text-white hover:bg-black`}
    >
      <VolumeX size={18} aria-hidden />
      {autoplayLabels.unmute}
    </button>
  );
}

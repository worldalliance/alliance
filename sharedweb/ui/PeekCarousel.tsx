import { cn } from "@alliance/shared/styles/util";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

const SWIPE_THRESHOLD_PX = 50;
const SLIDE_GAP = "0.75rem";

/** Two slides and the edge of a third, or on a narrow screen one and the edge of the next. */
export const TWO_UP_SLIDE_WIDTH =
  "max(min(80%, 18rem), calc((100% - 1.5rem) / 2.1))";

const ARROW =
  "hidden size-8 cursor-pointer items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50 disabled:cursor-default disabled:opacity-40 pointer-fine:flex";

/** How many slides fit whole in the carousel, at least one. */
function useSlidesInView(count: number) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(1);
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const [first, second] = track.children;
      if (!(first instanceof HTMLElement) || !(second instanceof HTMLElement))
        return setInView(1);
      const step = second.offsetLeft - first.offsetLeft;
      // A pixel to spare, since these widths are rounded.
      const room = track.offsetWidth - first.offsetWidth + 1;
      setInView(step > 0 ? Math.max(1, Math.floor(room / step) + 1) : 1);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    measure();
    return () => observer.disconnect();
  }, [count]);
  return { trackRef, inView };
}

/**
 * Slides narrower than the carousel, so the next one peeks in, moved by swipes,
 * dots, and arrows where there's a mouse, until the last slide is in view. The
 * caller owns the index, so it knows which slide is in front.
 */
export function PeekCarousel({
  count,
  index: requestedIndex,
  onIndexChange,
  renderSlide,
  slideKey,
  itemName,
  label,
  slideWidth = "82%",
  peekInteractive = false,
}: {
  count: number;
  index: number;
  onIndexChange: (index: number) => void;
  renderSlide: (position: number) => ReactNode;
  slideKey: (position: number) => string;
  /** What a slide is, for the controls' names: "project" gives "Next project". */
  itemName: string;
  label?: string;
  /** A CSS width, relative to the carousel. */
  slideWidth?: string;
  /**
   * Lets the member use controls on slides not in front. Reaching one with
   * the keyboard brings its slide to the front. A pointer press doesn't: the
   * slide would move from under it before the click lands.
   */
  peekInteractive?: boolean;
}) {
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const { trackRef, inView } = useSlidesInView(count);
  const lastIndex = Math.max(0, count - inView);
  const index = Math.min(requestedIndex, lastIndex);
  const positions = Array.from({ length: count }, (_, position) => position);

  const handleTouchEnd = (event: React.TouchEvent) => {
    const start = touchStart.current;
    touchStart.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy))
      return;
    onIndexChange(
      dx < 0 ? Math.min(lastIndex, index + 1) : Math.max(0, index - 1),
    );
  };

  return (
    <div
      role="group"
      aria-label={label}
      aria-roledescription="carousel"
      className="flex flex-col gap-3"
    >
      <div
        className="overflow-clip touch-pan-y"
        onTouchStart={(event) => {
          const touch = event.touches[0];
          touchStart.current = touch
            ? { x: touch.clientX, y: touch.clientY }
            : null;
        }}
        onTouchEnd={handleTouchEnd}
      >
        <div
          ref={trackRef}
          aria-live="polite"
          className="flex transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{
            gap: SLIDE_GAP,
            transform: `translateX(calc(-${index} * (${slideWidth} + ${SLIDE_GAP})))`,
          }}
        >
          {positions.map((position) => (
            <div
              key={slideKey(position)}
              role="group"
              aria-roledescription="slide"
              aria-label={`${position + 1} of ${count}`}
              inert={
                !peekInteractive &&
                (position < index || position >= index + inView)
              }
              onFocus={
                peekInteractive && position !== index
                  ? (event) => {
                      if (event.target.matches(":focus-visible"))
                        onIndexChange(Math.min(position, lastIndex));
                    }
                  : undefined
              }
              className="shrink-0"
              style={{ width: slideWidth }}
            >
              {renderSlide(position)}
            </div>
          ))}
        </div>
      </div>

      {lastIndex > 0 && (
        <div className="flex items-center justify-center">
          <button
            type="button"
            aria-label={`Previous ${itemName}`}
            disabled={index === 0}
            onClick={() => onIndexChange(index - 1)}
            className={cn(ARROW, "mr-2")}
          >
            <ChevronLeft size={18} aria-hidden />
          </button>
          {positions.slice(0, lastIndex + 1).map((position) => (
            <button
              key={slideKey(position)}
              type="button"
              onClick={() => onIndexChange(position)}
              aria-label={`Show ${itemName} ${position + 1} of ${count}`}
              aria-current={position === index ? "true" : undefined}
              className="flex size-6 cursor-pointer items-center justify-center"
            >
              <span
                className={cn(
                  "h-2 rounded-full transition-all duration-150 motion-reduce:transition-none",
                  position === index ? "w-5 bg-zinc-700" : "w-2 bg-zinc-300",
                )}
              />
            </button>
          ))}
          <button
            type="button"
            aria-label={`Next ${itemName}`}
            disabled={index === lastIndex}
            onClick={() => onIndexChange(index + 1)}
            className={cn(ARROW, "ml-2")}
          >
            <ChevronRight size={18} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}

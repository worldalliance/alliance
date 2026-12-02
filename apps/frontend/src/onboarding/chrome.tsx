import { cn } from "@alliance/shared/styles/util";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { PROGRESS_SEGMENTS } from "./flow";
import { useScrollFeather } from "./useScrollFeather";

/** Staggers a screen's contents in, top to bottom. */
export function riseStyle(index: number): CSSProperties {
  return { animationDelay: `${120 + index * 110}ms` };
}

/** Bar height comes off `--ob-bar`, so a caller can run it thinner. */
export function ProgressSegments({
  segments,
  filled,
  className,
}: {
  segments: number;
  filled: number;
  className?: string;
}) {
  return (
    <div
      className={cn("pointer-events-none grid", className)}
      style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
      aria-hidden
    >
      {Array.from({ length: segments }, (_, i) => (
        <span
          key={i}
          className="h-[var(--ob-bar,3px)] overflow-hidden rounded-full bg-white/40"
        >
          <span
            className="block h-full origin-left rounded-full bg-white transition-transform duration-500 ease-out"
            style={{ transform: `scaleX(${i < filled ? 1 : 0})` }}
          />
        </span>
      ))}
    </div>
  );
}

export function ProgressTrack({ filled }: { filled: number }) {
  return (
    <div
      className="pointer-events-none absolute inset-x-5 z-20 sm:inset-x-8 lg:inset-x-14"
      style={{
        // The panel's keyboard padding grows its padding box, which is what an
        // absolute offset resolves against, so the track has to clear it too.
        bottom:
          "calc(var(--ob-progress-bottom) + var(--ob-keyboard-inset, 0px))",
      }}
    >
      <ProgressSegments
        segments={PROGRESS_SEGMENTS}
        filled={filled}
        className="gap-3 sm:gap-5"
      />
    </div>
  );
}

export function StepEyebrow({ children }: { children: ReactNode }) {
  return (
    <p
      className="ob-display ob-rise shrink-0 text-center text-[length:var(--ob-eyebrow)] text-white"
      style={riseStyle(0)}
    >
      {children}
    </p>
  );
}

export function StepHeadline({
  children,
  className,
  index = 1,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
}) {
  return (
    <h1
      className={cn(
        "ob-rise mx-auto max-w-[54rem] shrink-0 text-center text-[length:var(--ob-h1)] leading-[1.2] font-normal text-balance text-white",
        className,
      )}
      style={riseStyle(index)}
    >
      {children}
    </h1>
  );
}

const NAV_BUTTON = "min-h-11 gap-2 rounded-lg px-6 sm:min-w-[13rem]";

const NAV_PRIMARY = "border-transparent bg-white text-(--ob-tone-ink)";

const NAV_SECONDARY =
  "border-white/70 bg-transparent text-white hover:bg-white/10";

export function FooterNav({
  onBack,
  onNext,
  nextLabel,
  nextDisabled = false,
  loading = false,
  index = 3,
}: {
  onBack?: () => void;
  onNext: () => void;
  nextLabel: string;
  nextDisabled?: boolean;
  loading?: boolean;
  index?: number;
}) {
  return (
    <div
      data-ob-nav
      className="ob-rise mx-auto flex w-fit shrink-0 gap-3"
      style={{ ...riseStyle(index), marginTop: "var(--ob-band-gap)" }}
    >
      {onBack && (
        <Button
          color={ButtonColor.Outline}
          className={cn(NAV_BUTTON, NAV_SECONDARY)}
          onClick={onBack}
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back
        </Button>
      )}
      <Button
        color={ButtonColor.WhiteBorderless}
        className={cn(
          NAV_BUTTON,
          NAV_PRIMARY,
          "aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-white",
        )}
        // Pending stays focusable, so a keyboard or screen reader user who
        // pressed it keeps their place when it changes after a failed save.
        onClick={() => {
          if (!loading) onNext();
        }}
        disabled={nextDisabled}
        aria-disabled={loading || undefined}
      >
        {loading ? (
          <Spinner size="small" color="fill-[var(--ob-tone-ink)]" />
        ) : (
          <>
            {nextLabel}
            <ArrowRight className="size-4" aria-hidden />
          </>
        )}
      </Button>
    </div>
  );
}

export function StepNote({
  children,
  className,
  index = 3,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
}) {
  return (
    <p
      className={cn(
        "ob-rise mx-auto max-w-[46rem] shrink-0 text-center text-[length:var(--ob-body)] leading-snug text-pretty text-white",
        className,
      )}
      style={riseStyle(index)}
    >
      {children}
    </p>
  );
}

export function StepLayout({
  eyebrow,
  children,
  footer,
  className,
  fill = false,
}: {
  eyebrow?: string | null;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  /**
   * Caps the body at the height it was given instead of letting it grow the
   * scroller, for a screen that absorbs a short viewport inside itself. It
   * gives up scrolling with it: the entry animation translates its subject down
   * into place, and a translated box counts toward `scrollHeight`, which would
   * flash a scrollbar for as long as the animation ran.
   */
  fill?: boolean;
}) {
  const scroller = useScrollFeather<HTMLDivElement>();

  return (
    <div
      className={cn(
        "flex h-full flex-col overflow-hidden px-5 sm:px-8 lg:px-[6.5%]",
        className,
      )}
      style={{
        paddingTop: "var(--ob-pad-top)",
        paddingBottom: "var(--ob-pad-bottom)",
      }}
    >
      {eyebrow && <StepEyebrow>{eyebrow}</StepEyebrow>}
      <div
        ref={scroller.ref}
        className={cn(
          "min-h-0 flex-1 overscroll-contain",
          fill ? "overflow-hidden" : "overflow-y-auto",
        )}
        style={{
          ...scroller.style,
          marginTop: eyebrow ? "var(--ob-band-gap)" : undefined,
        }}
      >
        <div
          className={cn(
            "flex flex-col justify-center",
            fill ? "h-full" : "min-h-full",
          )}
          style={{ gap: "var(--ob-gap)" }}
        >
          {children}
        </div>
      </div>
      {footer}
    </div>
  );
}

export const ACCOUNT_FIELD =
  "h-11 w-full rounded border border-zinc-300 bg-white px-3.5 text-base text-black outline-none placeholder:text-zinc-500 focus:border-[var(--ob-navy)]";

export const ACCOUNT_BUTTON = "w-full gap-2 py-2.5";

export function EmailDivider({
  label = "Or continue with email",
}: {
  label?: string;
}) {
  const rule = "h-px flex-1 bg-zinc-200";
  return (
    <p className="flex items-center gap-3 text-xs text-zinc-500">
      <span className={rule} aria-hidden />
      {label}
      <span className={rule} aria-hidden />
    </p>
  );
}

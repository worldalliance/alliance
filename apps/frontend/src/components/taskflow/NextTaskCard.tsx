import { taskFlow } from "@alliance/shared/lib/copy";
import { DrawnCopy } from "@alliance/shared/lib/drawnCopy";
import { getNextEvent } from "@alliance/shared/lib/largeActionCard";
import { type IntroHint } from "@alliance/shared/lib/useIntroHint";
import {
  describeNextTask,
  END_CARD_NAME,
  type NextTask,
  nextTaskName,
  tasksLeft,
} from "@alliance/shared/lib/useNextTask";
import { cn } from "@alliance/shared/styles/util";
import { prefersReducedMotion } from "@alliance/sharedweb/lib/reducedMotion";
import CheckIcon from "@alliance/sharedweb/ui/icons/CheckIcon";
import { ArrowRight } from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import TaskTimeInfo from "../../pages/app/TaskTimeInfo";
import { afterMotion, flowMotion, transition } from "./flowMotion";
import TaskFlowPreview from "./TaskFlowPreview";
import { FLOW_COLUMN } from "./TaskFlowScreen";

const SWIPE_OPENS_PX = 48;
const TAP_SLOP_PX = 6;

/** The surface's own fade as its flow closes, which the sweep adds its motion to. */
export const SURFACE_FADE = transition(flowMotion.recolor, "opacity");

const BOB = {
  keyframes: [
    { transform: "translateY(0)" },
    { transform: "translateY(-6px)", offset: 0.2 },
    { transform: "translateY(0)", offset: 0.4 },
    { transform: "translateY(0)" },
  ],
  options: { duration: 2400, iterations: Infinity, easing: "ease-in-out" },
};

function CardFace({
  next,
  swipes,
}: {
  next: NextTask | null;
  swipes: boolean;
}) {
  return (
    <span className={cn(swipes ? FLOW_COLUMN : "px-4", "block")}>
      {swipes ? (
        <span
          aria-hidden
          className="mx-auto mb-2.5 block h-1 w-9 rounded-full bg-zinc-300"
        />
      ) : null}
      {next ? (
        <span className="block">
          <span className="mb-1 flex items-start gap-x-3">
            <span
              className={cn(
                "min-w-0 flex-1",
                next.action.project
                  ? "text-sm text-green"
                  : "font-title text-base text-zinc-900",
              )}
            >
              {next.action.project?.name ?? next.action.name}
            </span>
            <ArrowRight aria-hidden className="size-5 shrink-0 text-green" />
          </span>
          {next.action.project ? (
            <span className="font-title block text-base text-zinc-900">
              {next.action.name}
            </span>
          ) : null}
          <span className="mt-3 block">
            <TaskTimeInfo
              action={next.action}
              nextEvent={getNextEvent(next.action)}
            />
          </span>
        </span>
      ) : (
        <span className="flex items-center gap-x-2 text-base text-zinc-900">
          <CheckIcon size={20} aria-hidden />
          <span className="min-w-0 flex-1">{taskFlow.allTasksCompleted}</span>
          <span className="flex shrink-0 items-center gap-x-1 text-sm text-green">
            {taskFlow.exit}
            <ArrowRight aria-hidden className="size-5" />
          </span>
        </span>
      )}
    </span>
  );
}

/**
 * The member's next task, peeking up from the bottom of the completion
 * screen: across its full width where it `swipes`, else as wide as the
 * content column. Below it hangs the next task's first screen, which a drag
 * up reveals. A tap, or a swipe far enough, slides both up over `surface`
 * until that screen is where the flow panel will show it, the card itself
 * leaving over the top, then calls `onOpen`. With no `next` task it says all
 * are completed, and the drag carries `surface` itself away over the top
 * instead, uncovering what lies beneath it.
 */
export default function NextTaskCard({
  next,
  swipes,
  surface,
  drawn,
  onDrawn,
  hint,
  onOpen,
}: {
  next: NextTask | null;
  swipes: boolean;
  surface: RefObject<HTMLElement | null>;
  /** Whether what the swipe uncovers has drawn; the card stays hidden until it has, so no swipe uncovers a blank page. */
  drawn: boolean;
  /** Hears whether the next task's first screen has drawn. */
  onDrawn: (drawn: boolean) => void;
  hint: IntroHint;
  onOpen: () => void;
}) {
  const sweeps = next === null;
  const card = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLButtonElement>(null);
  const bobber = useRef<HTMLDivElement>(null);
  const drag = useRef<{ startY: number; moved: boolean } | null>(null);
  const dragged = useRef(false);
  const opening = useRef(false);
  const [lift, setLift] = useState(0);
  const descriptionId = useId();
  const [dragging, setDragging] = useState(false);
  const [rising, setRising] = useState(false);
  const [frame, setFrame] = useState({ left: 0, width: 0, height: 0 });
  const hinting = swipes && hint.showing && !dragging && lift === 0;

  // The preview spans the surface, offset so its column lines up with the
  // panel's once it reaches the top. A passive effect, since the
  // surface's ref attaches after this card's layout effects run.
  useEffect(() => {
    const over = surface.current;
    const element = card.current;
    if (!over || !element) return;
    const measure = () => {
      const outer = over.getBoundingClientRect();
      setFrame({
        left: element.getBoundingClientRect().left - outer.left,
        width: outer.width,
        height: outer.height,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(over);
    return () => observer.disconnect();
  }, [surface]);

  useEffect(() => {
    const element = bobber.current;
    if (!hinting || !element || prefersReducedMotion()) return;
    const bob = element.animate(BOB.keyframes, BOB.options);
    return () => bob.cancel();
  }, [hinting]);

  const unmounted = useRef(false);
  useEffect(() => {
    unmounted.current = false;
    return () => {
      unmounted.current = true;
    };
  }, []);

  const open = async () => {
    if (opening.current) return;
    opening.current = true;
    if (swipes) hint.used();
    const element = face.current;
    const over = surface.current;
    if (!element || !over || prefersReducedMotion()) {
      onOpen();
      return;
    }
    const top = sweeps
      ? over.getBoundingClientRect().height
      : element.getBoundingClientRect().bottom -
        over.getBoundingClientRect().top;
    setRising(true);
    setLift(lift - top);
    await afterMotion(flowMotion.rise);
    if (!unmounted.current) onOpen();
  };

  const swipeHandlers = swipes
    ? {
        onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
          if (!event.isPrimary || event.button !== 0 || opening.current) {
            return;
          }
          drag.current = { startY: event.clientY, moved: false };
          dragged.current = false;
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
        },
        onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => {
          const current = drag.current;
          if (!current) return;
          const dy = event.clientY - current.startY;
          if (Math.abs(dy) > TAP_SLOP_PX) current.moved = true;
          setLift(Math.min(0, dy));
        },
        onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => {
          const current = drag.current;
          drag.current = null;
          setDragging(false);
          if (!current?.moved) return;
          dragged.current = true;
          if (event.clientY - current.startY <= -SWIPE_OPENS_PX && drawn) {
            void open();
          } else setLift(0);
        },
        onPointerCancel: () => {
          drag.current = null;
          setDragging(false);
          setLift(0);
        },
      }
    : {};

  const motion = rising ? flowMotion.rise : flowMotion.recolor;
  const liftStyle = {
    transform: `translateY(${lift}px)`,
    transition: dragging ? "" : transition(motion, "transform"),
  };
  // Before paint, so the surface keeps up with the finger.
  useLayoutEffect(() => {
    const over = surface.current;
    if (!sweeps || !over) return;
    over.style.transform = liftStyle.transform;
    over.style.transition = [liftStyle.transition, SURFACE_FADE]
      .filter(Boolean)
      .join(", ");
  });
  // A card replaced mid-drag leaves the screen it was carrying behind.
  useLayoutEffect(() => {
    const over = surface.current;
    if (!sweeps || !over) return;
    return () => {
      over.style.transform = "";
      over.style.transition = SURFACE_FADE;
    };
  }, [sweeps, surface]);
  return (
    <div
      ref={bobber}
      className={cn(!swipes && FLOW_COLUMN)}
      style={drawn ? undefined : { visibility: "hidden" }}
      data-keeps-open
    >
      <div
        ref={card}
        className="relative z-10"
        style={sweeps ? undefined : liftStyle}
      >
        <p
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-full pb-2 text-center text-sm text-green",
            !hinting && "opacity-0",
          )}
          style={{ transition: transition(flowMotion.fade, "opacity") }}
        >
          {taskFlow.swipeUp}
        </p>
        {next ? (
          <p
            aria-hidden
            className={cn(
              swipes ? FLOW_COLUMN : "px-4",
              "flex justify-between pb-1.5 text-xs text-zinc-500",
              lift !== 0 && "opacity-0",
            )}
            style={{ transition: transition(flowMotion.fade, "opacity") }}
          >
            <span className={cn(swipes && "text-green")}>
              {taskFlow.nextTask}
            </span>
            <span>{tasksLeft(next)}</span>
          </p>
        ) : null}
        <div
          className="pointer-events-none absolute inset-x-0 top-full overflow-hidden"
          style={{ height: frame.height }}
        >
          <div
            className="absolute top-0 h-full"
            style={{ left: -frame.left, width: frame.width }}
          >
            {next ? (
              <TaskFlowPreview
                copy={DrawnCopy.First}
                actionId={next.action.id}
                onDrawn={onDrawn}
              />
            ) : null}
          </div>
        </div>
        <button
          ref={face}
          type="button"
          aria-label={next ? nextTaskName(next) : END_CARD_NAME}
          aria-describedby={next ? descriptionId : undefined}
          className={cn(
            swipes
              ? "touch-none pt-2.5"
              : "cursor-pointer pt-4 transition-colors",
            !swipes && !rising && "hover:bg-zinc-50",
            "relative block w-full rounded-t-2xl bg-white pb-[max(1rem,env(safe-area-inset-bottom))] text-left shadow-[0_-6px_20px_rgba(0,0,0,0.08)] select-none",
          )}
          {...swipeHandlers}
          onClick={() => {
            // The click that ends a swipe.
            if (dragged.current) {
              dragged.current = false;
              return;
            }
            void open();
          }}
        >
          <CardFace next={next} swipes={swipes} />
        </button>
        {next ? (
          <span id={descriptionId} hidden>
            {describeNextTask(next)}
          </span>
        ) : null}
        {hinting ? (
          // Fills in under the bob, so the card grows rather than lifts.
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-full h-4 bg-white"
          />
        ) : null}
      </div>
    </div>
  );
}

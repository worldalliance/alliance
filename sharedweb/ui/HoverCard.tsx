import { cn } from "@alliance/shared/styles/util";
import { mergeProps } from "@base-ui/react/merge-props";
import { PreviewCard } from "@base-ui/react/preview-card";
import type React from "react";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { StyleWithVars } from "./cssVars";
import { zIndex } from "./zIndex";

type PositionerProps = React.ComponentProps<typeof PreviewCard.Positioner>;
type Side = Exclude<
  NonNullable<PositionerProps["side"]>,
  "inline-start" | "inline-end"
>;
type Align = NonNullable<PositionerProps["align"]>;
type Anchor = PositionerProps["anchor"];

type Line = { link: Element; index: number };
type Pointer = Pick<MouseEvent, "clientX" | "clientY">;

const HoverCardContext = createContext<{
  anchor: Anchor;
  onPointerOver: (link: Element, pointer: Pointer) => void;
  onPointerLeave: () => void;
}>({ anchor: undefined, onPointerOver: () => {}, onPointerLeave: () => {} });

const OPENS_AT_FIRST_LINE: Record<PreviewCard.Root.ChangeEventReason, boolean> =
  {
    "trigger-focus": true,
    "trigger-hover": false,
    "trigger-press": false,
    "outside-press": false,
    "escape-key": false,
    "imperative-action": false,
    none: false,
  };

function distanceToRect(rect: DOMRect, { clientX, clientY }: Pointer) {
  return Math.hypot(
    Math.max(rect.left - clientX, 0, clientX - rect.right),
    Math.max(rect.top - clientY, 0, clientY - rect.bottom),
  );
}

function lineNearest(link: Element, pointer: Pointer): Line {
  const distances = [...link.getClientRects()].map((rect) =>
    distanceToRect(rect, pointer),
  );
  // Where lines touch or overlap, the later one is painted on top.
  return { link, index: distances.lastIndexOf(Math.min(...distances)) };
}

// A wrapped link's bounding box spans all its lines, so the middle of it can be
// far from any of the link's text.
function lineAnchor({ link, index }: Line): Anchor {
  return {
    contextElement: link,
    // Resizing while the card is open can leave the link on fewer lines.
    getBoundingClientRect: () => {
      const lines = [...link.getClientRects()];
      return lines[index] ?? lines.at(-1) ?? link.getBoundingClientRect();
    },
  };
}

function HoverCard({ onOpenChange, ...props }: PreviewCard.Root.Props) {
  const [line, setLine] = useState<Line>();
  const anchor = useMemo(() => line && lineAnchor(line), [line]);
  const anchorTo = useCallback(
    (next: Line) =>
      setLine((current) =>
        current?.link === next.link && current.index === next.index
          ? current
          : next,
      ),
    [],
  );

  const [hoveredLink, setHoveredLink] = useState<Element>();
  const lastPointer = useRef<Pointer>(null);
  const onPointerOver = (link: Element, pointer: Pointer) => {
    lastPointer.current = pointer;
    setHoveredLink(link);
    anchorTo(lineNearest(link, pointer));
  };
  const onPointerLeave = () => setHoveredLink(undefined);

  // Scrolling and resizing can put another line under a still pointer, with no
  // mouse event.
  useEffect(() => {
    if (!hoveredLink) return;
    const pickLineAgain = () => {
      if (lastPointer.current) {
        anchorTo(lineNearest(hoveredLink, lastPointer.current));
      }
    };
    window.addEventListener("scroll", pickLineAgain, true);
    window.addEventListener("resize", pickLineAgain);
    return () => {
      window.removeEventListener("scroll", pickLineAgain, true);
      window.removeEventListener("resize", pickLineAgain);
    };
  }, [hoveredLink, anchorTo]);

  return (
    <HoverCardContext value={{ anchor, onPointerOver, onPointerLeave }}>
      <PreviewCard.Root
        data-slot="hover-card"
        onOpenChange={(open, details) => {
          if (open && OPENS_AT_FIRST_LINE[details.reason] && details.trigger) {
            setHoveredLink(undefined);
            anchorTo({ link: details.trigger, index: 0 });
          }
          onOpenChange?.(open, details);
        }}
        {...props}
      />
    </HoverCardContext>
  );
}

function HoverCardTrigger({
  delay = 0,
  closeDelay = 0,
  ...props
}: PreviewCard.Trigger.Props) {
  const { onPointerOver, onPointerLeave } = use(HoverCardContext);
  const followPointer = ({
    currentTarget,
    clientX,
    clientY,
  }: React.MouseEvent) => onPointerOver(currentTarget, { clientX, clientY });

  return (
    <PreviewCard.Trigger
      data-slot="hover-card-trigger"
      delay={delay}
      closeDelay={closeDelay}
      {...mergeProps<typeof PreviewCard.Trigger>(
        {
          onMouseEnter: followPointer,
          onMouseMove: followPointer,
          onMouseLeave: onPointerLeave,
        },
        props,
      )}
    />
  );
}

function HoverCardContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  ...props
}: PreviewCard.Popup.Props & {
  align?: Align;
  alignOffset?: number;
  side?: Side;
  sideOffset?: number;
}) {
  const { anchor } = use(HoverCardContext);
  const gapStyle: StyleWithVars = { "--hover-card-gap": `${sideOffset}px` };

  return (
    <PreviewCard.Portal data-slot="hover-card-portal">
      <PreviewCard.Positioner
        anchor={anchor}
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        // Base UI keeps the card open across the gap only beside the trigger's
        // whole box, so this makes the gap part of the card for the other lines.
        className={cn(
          zIndex.popover,
          "isolate before:absolute before:inset-0 before:-z-10",
          "data-[side=top]:before:-bottom-(--hover-card-gap) data-[side=bottom]:before:-top-(--hover-card-gap)",
          "data-[side=left]:before:-right-(--hover-card-gap) data-[side=right]:before:-left-(--hover-card-gap)",
        )}
        style={gapStyle}
      >
        <PreviewCard.Popup
          data-slot="hover-card-content"
          className={cn(
            "rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-sm font-medium text-zinc-700 shadow-sm outline-none transition-opacity duration-100",
            className,
          )}
          {...props}
        />
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  );
}

export { HoverCard, HoverCardContent, HoverCardTrigger };

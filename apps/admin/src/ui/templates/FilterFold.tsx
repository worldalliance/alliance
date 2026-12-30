import { ChevronDown } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { formatCount } from "../../lib/formatNumber";
import Button, { ButtonVariant } from "../Button";
import { cn } from "../cn";

/**
 * Controls in a `FilterBar` or a view's bar that a narrow frame folds behind
 * one button, so they don't fill the screen above the list. Elsewhere they sit
 * in the bar as if this weren't here.
 */
export function FilterFold({
  label = "Filters",
  active = 0,
  children,
}: {
  label?: string;
  /** How many are set, shown on the button since they may be out of sight. */
  active?: number;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <Button
        variant={ButtonVariant.Default}
        size="small"
        className="@2xl:hidden"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {label}
        {active > 0 && (
          <span className="text-fg-muted tabular-nums">
            {formatCount(active)}
            <span className="sr-only"> set</span>
          </span>
        )}
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 transition-transform duration-fast",
            open && "rotate-180",
          )}
        />
      </Button>
      <div
        id={id}
        className={cn(
          "@max-2xl:order-last @max-2xl:basis-full @max-2xl:flex-wrap @max-2xl:items-center @max-2xl:gap-2 @2xl:contents",
          open ? "flex" : "hidden",
        )}
      >
        {children}
      </div>
    </>
  );
}

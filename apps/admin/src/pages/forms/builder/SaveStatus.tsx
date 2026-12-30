import { cn } from "../../../ui/cn";
import type { SaveStatus as Status } from "./saveStatusRules";

/** The save state. The toolbar's slot has a fixed width, so its text never moves the rest. */
export function SaveStatus({ status }: { status: Status }) {
  return (
    <p
      role={status.failed ? "alert" : "status"}
      aria-label="Save state"
      title={status.text || undefined}
      className={cn(
        "line-clamp-2 text-right max-md:max-w-20 empty:max-md:hidden md:w-32 md:shrink-0 text-caption",
        status.failed ? "text-danger" : "text-fg-muted",
      )}
    >
      {status.text}
    </p>
  );
}

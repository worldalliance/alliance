import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { cn } from "../cn";
import { linkClass } from "../styles";

/**
 * Explanatory text that keeps to two lines in a narrow frame, with "More" when
 * there is more of it, so it doesn't push the page's own content down.
 */
export function Clamped({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const text = ref.current;
    if (!text || open) return;
    const measure = () => setCut(text.scrollHeight > text.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(text);
    return () => observer.disconnect();
  }, [open, children]);

  return (
    <div className="flex items-end gap-2">
      <div
        ref={ref}
        id={id}
        className={cn(
          "min-w-0 flex-1",
          // A link past the cut shows when the keyboard reaches it.
          !open && "@max-2xl:line-clamp-2 focus-within:line-clamp-none",
        )}
      >
        {children}
      </div>
      {(cut || open) && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className={cn(linkClass, "shrink-0 @2xl:hidden")}
        >
          {open ? "Less" : "More"}
        </button>
      )}
    </div>
  );
}

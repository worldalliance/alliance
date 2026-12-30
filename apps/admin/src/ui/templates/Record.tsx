import { ChevronDown } from "lucide-react";
import { Fragment, type ReactNode, useId, useState } from "react";
import Button, { ButtonVariant } from "../Button";
import { cn } from "../cn";

/**
 * A Record's body: the main column, with the side panel at a fixed width on
 * its right. In a narrow frame it is above the main column, closed until asked
 * for, so each tab opens on its own content.
 */
export function RecordBody({
  side,
  children,
}: {
  side: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const sideId = useId();
  return (
    <div className="flex flex-1 flex-col @4xl:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-section px-page pt-section pb-12">
        {children}
      </div>
      <aside className="order-first shrink-0 border-b border-line bg-canvas px-page py-card @max-4xl:py-2 @4xl:order-none @4xl:px-6 @4xl:w-80 @4xl:border-b-0 @4xl:border-l">
        <Button
          variant={ButtonVariant.Default}
          size="small"
          className="@4xl:hidden"
          aria-expanded={open}
          aria-controls={sideId}
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide details" : "Show details"}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "size-4 transition-transform duration-fast",
              open && "rotate-180",
            )}
          />
        </Button>
        <div
          id={sideId}
          className={cn(open ? "@max-4xl:py-3" : "@max-4xl:hidden")}
        >
          {side}
        </div>
      </aside>
    </div>
  );
}

/** A titled group in a side panel or an inspector. */
export function SidePanelSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-1 border-b border-line pb-4 not-first:pt-4 last:border-b-0">
      <h2 className="pb-1 text-caption font-medium text-fg-muted">{title}</h2>
      {children}
    </section>
  );
}

/** The label and value rows of a side panel. */
export function FactList({ children }: { children: ReactNode }) {
  return <dl className="flex flex-col">{children}</dl>;
}

/** Lets a path or MIME type break after each "/" before breaking mid-word. */
const breakAfterSlashes = (text: string) => (
  <span>
    {text.split("/").map((part, index) => (
      <Fragment key={index}>
        {index > 0 && (
          <>
            /<wbr />
          </>
        )}
        {part}
      </Fragment>
    ))}
  </span>
);

/** A long value wraps, after a "/" where a string has one, else anywhere. */
export function Fact({
  label,
  children,
}: {
  label: string;
  /** "—" when the server has no value. */
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-9 items-center">
      <dt className="w-27 shrink-0 pr-2 text-fg-muted">{label}</dt>
      <dd className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 wrap-anywhere">
        {typeof children === "string" ? breakAfterSlashes(children) : children}
      </dd>
    </div>
  );
}

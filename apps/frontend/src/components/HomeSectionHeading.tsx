import type { ReactNode } from "react";

/**
 * A tasks-page section heading, which stays at the top of its column until the
 * next section's pushes it out. It carries the space around itself, so sections
 * have none between them; `.heading-inset-scroll` in index.css starts the
 * column's scroll bar below a one-line heading, so the two heights match.
 */
export default function HomeSectionHeading({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="sticky top-0 z-10 -mx-2 bg-page px-2 pt-4 pb-4 shadow-[0_-1px_0_var(--color-page)] sm:pt-8">
      {children}
    </div>
  );
}

import { type ReactNode, useEffect, useRef } from "react";
import { Link } from "react-router";
import { formatCount } from "../../lib/formatNumber";
import type { Crumb } from "../../places";
import { TabsList, TabsTab } from "../Tabs";
import { Clamped } from "./Clamped";

export type PageTab<T extends string = string> = {
  id: T;
  label: string;
  /** Only where today's page shows this count. `null` when it couldn't load: the tab shows "!". */
  count?: number | null;
};

export type PageHeaderProps = {
  /** The links above this page, nearest last. */
  trail: readonly Crumb[];
  /** The page's name: the `h1`, and the end of the trail. */
  title: string;
  /**
   * A person record's picture, before the title, in a fixed box so its image
   * arriving moves nothing: `<AvatarProfile pfp={…} size="medium" alt="" />`.
   */
  avatar?: ReactNode;
  /** The record's status badge, directly after the title. */
  badge?: ReactNode;
  /**
   * One muted line under the title: a count, or a record's facts. Pass `""`
   * while the record loads, which holds the line so nothing below moves.
   */
  description?: ReactNode;
  /** At most one primary button, then secondary ones, then a "More" menu. */
  actions?: ReactNode;
};

export function PageHeader({
  trail,
  title,
  avatar,
  badge,
  description,
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex shrink-0 flex-col gap-1 px-page pt-page-top">
      {/* An area's own page has no trail; the row stays so every title sits at one height, except in a narrow frame, where it would only push the page down. */}
      <div className="min-h-4 @max-2xl:empty:hidden">
        {trail.length > 0 && (
          <nav aria-label="Breadcrumb">
            <ol className="flex items-center gap-1.5 text-caption text-fg-muted">
              {trail.map((crumb) => (
                <li
                  key={crumb.to}
                  className="group/crumb flex min-w-0 items-center gap-1.5"
                >
                  <Link
                    to={crumb.to}
                    title={crumb.label}
                    className="truncate rounded-sm focus-ring hover:text-fg hover:underline"
                  >
                    {crumb.label}
                  </Link>
                  <span
                    aria-hidden="true"
                    className="shrink-0 text-line-strong @max-2xl:group-nth-last-2/crumb:hidden"
                  >
                    /
                  </span>
                </li>
              ))}
              {/* A narrow frame leaves it to the title right under it. */}
              <li
                aria-current="page"
                className="min-w-0 truncate font-medium text-fg @max-2xl:hidden"
              >
                {title}
              </li>
            </ol>
          </nav>
        )}
      </div>
      <div className="flex min-h-control flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 @max-2xl:basis-28">
          {avatar !== undefined && (
            <span className="flex size-control shrink-0 items-center justify-center">
              {avatar}
            </span>
          )}
          <div className="flex min-w-0 items-center gap-x-2.5 gap-y-1 @max-2xl:flex-wrap">
            <h1 className="min-w-0 text-title font-semibold wrap-break-word @2xl:truncate">
              {title}
            </h1>
            {badge && (
              <span className="flex shrink-0 items-center">{badge}</span>
            )}
          </div>
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2 @2xl:shrink-0">
            {actions}
          </div>
        )}
      </div>
      {description !== undefined && (
        <div className="min-h-lh text-fg-muted">
          <Clamped>{description}</Clamped>
        </div>
      )}
    </header>
  );
}

const PEEK = 40;

/** The tab row under a page header. Sits inside a `Tabs` root, which `Page` provides. */
export function PageTabList({
  tabs,
  value,
}: {
  tabs: readonly PageTab[];
  value: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Not scrollIntoView, which would scroll the page as well as the row. The
  // next tab is left peeking in, so the row reads as one that scrolls.
  useEffect(() => {
    const row = ref.current;
    const tab = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!row || !tab) return;
    const box = row.getBoundingClientRect();
    const at = tab.getBoundingClientRect();
    if (at.left < box.left + PEEK) row.scrollLeft += at.left - box.left - PEEK;
    else if (at.right > box.right - PEEK)
      row.scrollLeft += at.right - box.right + PEEK;
  }, [value]);

  return (
    <TabsList ref={ref} className="mt-3 shrink-0 px-page">
      {tabs.map((tab) => (
        <TabsTab key={tab.id} value={tab.id}>
          {tab.label}
          {tab.count !== undefined && (
            <span className="text-caption text-fg-muted tabular-nums">
              {tab.count === null ? (
                <>
                  <span aria-hidden="true">!</span>
                  <span className="sr-only">(count couldn't load)</span>
                </>
              ) : (
                formatCount(tab.count)
              )}
            </span>
          )}
        </TabsTab>
      ))}
    </TabsList>
  );
}

import { Search } from "lucide-react";
import { useOpenPalette } from "../../shell/openPalette";
import { Kbd } from "../../ui/Kbd";

/** Home's way into the palette: looks like a search box, opens the real one. */
export function HomeSearch() {
  return (
    <button
      type="button"
      onClick={useOpenPalette()}
      className="flex h-12 w-full items-center gap-2.5 rounded-card border border-line-control bg-surface px-4 text-left text-heading text-fg-muted shadow-xs transition-colors duration-fast focus-ring hover:bg-surface-2"
    >
      <Search className="size-4.5 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1 truncate">
        Search pages, tasks and members
      </span>
      <span aria-hidden="true" className="max-md:hidden">
        <Kbd>⌘K</Kbd>
      </span>
    </button>
  );
}

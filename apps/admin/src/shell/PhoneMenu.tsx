import { isProduction } from "@alliance/sharedweb/lib/config";
import { useMediaQuery } from "@alliance/sharedweb/lib/useMediaQuery";
import { Dialog } from "@base-ui/react/dialog";
import { Menu, Search } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Link, useLocation } from "react-router";
import Badge, { BadgeTone } from "../ui/Badge";
import Button, { ButtonVariant, buttonVariants } from "../ui/Button";
import { cn } from "../ui/cn";
import { zIndex } from "../ui/zIndex";
import Sidebar from "./Sidebar";

/** Tailwind's `max-md`, which the classes here and in `Sidebar` switch on. */
const PHONE = "(width < 48rem)";

/**
 * The bar at the top of a phone's screen, with search and the sidebar in a menu that
 * slides over the page. Wider screens show the sidebar beside the page instead.
 */
export function PhoneMenu({
  onOpenPalette,
  onOpenShortcuts,
  ...sidebar
}: Omit<
  ComponentProps<typeof Sidebar>,
  "expanded" | "onToggle" | "drawer" | "singleKeysOn"
>) {
  const { key } = useLocation();
  // The page it was opened on, so going anywhere closes it.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const phone = useMediaQuery(PHONE);
  const close = () => setOpenedAt(null);

  return (
    <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line bg-surface-2 px-page md:hidden">
      <Dialog.Root
        open={phone && openedAt === key}
        onOpenChange={(open) => setOpenedAt(open ? key : null)}
      >
        <Dialog.Trigger
          className={buttonVariants({
            variant: ButtonVariant.Default,
            size: "small",
          })}
        >
          <Menu className="size-4" aria-hidden />
          Menu
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Backdrop
            className={cn(zIndex.drawer, "fixed inset-0 bg-overlay")}
          />
          <Dialog.Popup
            aria-label="Menu"
            className={cn(
              zIndex.drawer,
              "fixed inset-y-0 left-0 w-72 max-w-full text-body text-fg shadow-pop outline-none",
            )}
          >
            <Sidebar
              {...sidebar}
              drawer
              expanded
              singleKeysOn={false}
              onToggle={close}
              onOpenPalette={() => {
                close();
                onOpenPalette();
              }}
              onOpenShortcuts={() => {
                close();
                onOpenShortcuts();
              }}
            />
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
      <Link
        to="/"
        className={cn(
          "min-w-0 truncate rounded-sm font-semibold focus-ring",
          isProduction() ? "text-danger" : "text-fg",
        )}
      >
        Alliance admin
      </Link>
      {isProduction() && (
        <Badge tone={BadgeTone.Danger} className="shrink-0 self-auto">
          <abbr title="Production">Prod</abbr>
        </Badge>
      )}
      <div className="ml-auto shrink-0">
        <Button
          variant={ButtonVariant.Default}
          size="small"
          onClick={onOpenPalette}
        >
          <Search className="size-4" aria-hidden />
          Search
        </Button>
      </div>
    </div>
  );
}

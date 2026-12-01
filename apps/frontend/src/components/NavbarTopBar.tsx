import { cn } from "@alliance/shared/styles/util";
import { Menu } from "lucide-react";
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { useAuth } from "../lib/AuthContext";
import {
  HOME_COLUMN,
  HOME_COLUMN_PADDING,
  HOME_SIDEBAR_PADDING,
} from "../lib/homeLayout";
import {
  NavbarOptionsContext,
  useImmersiveChrome,
} from "../lib/NavbarOptionsContext";
import NotificationsIcon from "./NotificationsIcon";
import ProfileDropdown from "./ProfileDropdown";
import SearchBar from "./SearchBar";
import { flowMotion, REDUCED_MOTION, transition } from "./taskflow/flowMotion";

const HEADER_STYLE = {
  transition: transition(flowMotion.recolor, "background-color", "box-shadow"),
};
const FADE_STYLE = { transition: transition(flowMotion.fade, "opacity") };

export function NavbarTopBar({
  onMenuClick,
  className,
  whiteBackground: whiteBackgroundProp,
}: {
  onMenuClick?: () => void;
  className?: string;
  whiteBackground?: boolean;
}) {
  const navbarOptions = useContext(NavbarOptionsContext);
  const whiteBackground =
    whiteBackgroundProp ?? navbarOptions?.options?.whiteBackground ?? false;
  const { immersive, success } = useImmersiveChrome();
  const { isAuthenticated } = useAuth();
  const navbarTopBarRef = useRef<HTMLDivElement | null>(null);

  const scrollbarSpacerRef = useRef<HTMLDivElement | null>(null);

  const updateNavbarTopBarHeight = useCallback(() => {
    if (navbarTopBarRef.current) {
      document.documentElement.style.setProperty(
        "--navbar-top-bar-height",
        `${navbarTopBarRef.current.offsetHeight}px`,
      );
    }
  }, []);

  useLayoutEffect(() => {
    updateNavbarTopBarHeight();

    const handleResize = () => {
      updateNavbarTopBarHeight();
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, [updateNavbarTopBarHeight]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    if (!isAuthenticated) {
      document.documentElement.style.setProperty(
        "--navbar-top-bar-height",
        "0px",
      );
      return;
    }

    if (
      document.documentElement.style.getPropertyValue(
        "--navbar-top-bar-height",
      ) === "0px"
    ) {
      requestAnimationFrame(() => {
        updateNavbarTopBarHeight();
      });
    }
  }, [isAuthenticated, updateNavbarTopBarHeight]);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute(
      "data-classic-scrollbars",
      (scrollbarSpacerRef.current?.offsetWidth ?? 0) > 0,
    );
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <header
      className={cn(
        "z-20 flex items-center gap-2 px-3 py-2 md:gap-0 md:px-0",
        // From md the flow panel (zIndex.drawer) sits below the bar, not over
        // it; the bar's menus drop over the panel only if the bar outranks it.
        // It stays under the collapsed rail (md:z-36), whose logo overhangs
        // it, and under zIndex.modal.
        immersive && "md:z-35",
        whiteBackground && !immersive ? "bg-white" : "bg-page",
        immersive && "shadow-[inset_0_-1px_0_var(--color-zinc-200)]",
        success && "bg-green shadow-none",
        "fixed top-0 left-0 right-0 md:left-[var(--nav-width)]",
        REDUCED_MOTION,
        className,
      )}
      style={HEADER_STYLE}
      ref={navbarTopBarRef}
    >
      {/* Menu button - mobile only */}
      {onMenuClick && (
        <button
          onClick={onMenuClick}
          className="md:hidden p-2 -ml-1 rounded-md hover:bg-zinc-100 focus:outline-none"
          aria-label="Toggle navigation"
        >
          <Menu size={24} />
        </button>
      )}
      <div
        inert={immersive}
        className={cn(
          "flex min-w-0 flex-1",
          HOME_SIDEBAR_PADDING,
          immersive && "opacity-0",
          REDUCED_MOTION,
        )}
        style={FADE_STYLE}
      >
        <div className={cn(HOME_COLUMN_PADDING, "min-w-0 flex-1 max-md:px-0")}>
          <div className={cn(HOME_COLUMN, "flex")}>
            <SearchBar
              shortcut={!immersive}
              className="max-sm:static md:max-w-sm"
            />
          </div>
        </div>
        {/* As wide as the scroll bar beside the tasks page's column. */}
        <div
          ref={scrollbarSpacerRef}
          className="heading-inset-scroll invisible max-h-0 shrink-0 overflow-y-scroll max-[899px]:absolute"
          aria-hidden
        />
      </div>
      {/* From 900px it lies over the search's row, so that can centre as the
          tasks page's column does with room to spare. */}
      <div className="flex shrink-0 items-center gap-2 min-[900px]:absolute min-[900px]:right-0 md:pr-4">
        <div
          inert={immersive}
          className={cn("relative", immersive && "opacity-0", REDUCED_MOTION)}
          style={FADE_STYLE}
        >
          <NotificationsIcon />
        </div>
        <div className="relative">
          <ProfileDropdown />
        </div>
      </div>
    </header>
  );
}

export default NavbarTopBar;

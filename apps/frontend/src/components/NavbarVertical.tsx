import { formatBadgeCount } from "@alliance/shared/lib/badgeCount";
import { useIncomingCommunityInvites } from "@alliance/shared/lib/useIncomingCommunityInvites";
import { cn } from "@alliance/shared/styles/util";
import { adminPathFor } from "@alliance/sharedweb/lib/zoneLinks";
import BottomSpacer from "@alliance/sharedweb/ui/BottomSpacer";
import {
  BookText,
  Globe,
  Layers,
  ListTodo,
  MessageSquare,
  Settings,
  UserPlus,
  Users,
} from "lucide-react";
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { href, Link, useLocation } from "react-router";
import { useAuth } from "../lib/AuthContext";
import { getAdminUrl } from "../lib/config";
import {
  NavbarOptionsContext,
  useImmersiveChrome,
} from "../lib/NavbarOptionsContext";
import { WalkthroughAnchor } from "../onboarding/walkthrough/steps";
import { useMessagingUnread } from "../pages/app/messages";
import { flowMotion, REDUCED_MOTION, transition } from "./taskflow/flowMotion";

export enum NavbarPage {
  Tasks = "Tasks",
  CurrentActions = "Projects",
  Activity = "Activity",
  Information = "Information",
  Groups = "Groups",
  Messages = "Messages",
  Invite = "Invites",
}

export const destinations: Record<NavbarPage, string> = {
  [NavbarPage.Tasks]: href("/tasks"),
  [NavbarPage.CurrentActions]: href("/actions"),
  [NavbarPage.Activity]: href("/feed"),
  [NavbarPage.Information]: href("/information"),
  [NavbarPage.Groups]: href("/groups"),
  [NavbarPage.Messages]: href("/messages"),
  [NavbarPage.Invite]: href("/invites"),
};

const RAIL_STYLE = {
  transition: [
    "translate 100ms ease-in-out",
    "transform 100ms ease-in-out",
    transition(flowMotion.nav, "width"),
    transition(flowMotion.recolor, "background-color", "color"),
  ].join(", "),
};
const STROKE_STYLE = { transition: transition(flowMotion.recolor, "opacity") };
const ITEM_RECOLOR_STYLE = {
  transition: transition(flowMotion.recolor, "color", "background-color"),
};
const LABEL_STYLE = { transition: transition(flowMotion.fade, "opacity") };

const getIcon = (page: NavbarPage, size: number) => {
  switch (page) {
    case NavbarPage.Tasks:
      return <ListTodo size={size} />;
    case NavbarPage.CurrentActions:
      return <Layers size={size} />;
    case NavbarPage.Messages:
      return <MessageSquare size={size} />;
    case NavbarPage.Information:
      return <BookText size={size} />;
    case NavbarPage.Groups:
      return <Users size={size} />;
    case NavbarPage.Activity:
      return <Globe size={size} />;
    case NavbarPage.Invite:
      return <UserPlus size={size} />;
    default:
      page satisfies never;
      return null;
  }
};

const NavbarVertical: React.FC<{
  todoActions: number;
  mobileNavOpen: boolean;
  onMobileNavOpenChange: (open: boolean) => void;
  whiteBackground?: boolean;
}> = ({
  todoActions,
  mobileNavOpen: open,
  onMobileNavOpenChange: setOpen,
  whiteBackground = false,
}: {
  todoActions: number;
  mobileNavOpen: boolean;
  onMobileNavOpenChange: (open: boolean) => void;
  whiteBackground?: boolean;
}) => {
  const { isAuthenticated, user } = useAuth();
  const navbarOptions = useContext(NavbarOptionsContext);
  const noBorder = navbarOptions?.options?.noBorder ?? false;
  const { immersive: collapsed, success } = useImmersiveChrome();
  const location = useLocation();

  const { pendingCommunityInvites } = useIncomingCommunityInvites();

  const unreadMessages = useMessagingUnread();

  const navRef = useRef<HTMLDivElement | null>(null);

  const navItems = [
    { page: NavbarPage.Tasks, destination: destinations[NavbarPage.Tasks] },
    {
      page: NavbarPage.CurrentActions,
      destination: destinations[NavbarPage.CurrentActions],
    },
    {
      page: NavbarPage.Activity,
      destination: destinations[NavbarPage.Activity],
    },
    { page: NavbarPage.Groups, destination: destinations[NavbarPage.Groups] },
    {
      page: NavbarPage.Messages,
      destination: destinations[NavbarPage.Messages],
    },
    { page: NavbarPage.Invite, destination: destinations[NavbarPage.Invite] },
    {
      page: NavbarPage.Information,
      destination: destinations[NavbarPage.Information],
    },
  ];

  const updateNavWidth = useCallback(() => {
    if (navRef.current) {
      document.documentElement.style.setProperty(
        "--nav-width",
        `${navRef.current.offsetWidth}px`,
      );
    }
  }, []);

  // Observing the nav itself, not the window, keeps `--nav-width` in step
  // with the collapse animation frame by frame.
  useLayoutEffect(() => {
    updateNavWidth();
    const nav = navRef.current;
    if (!nav) return;
    const observer = new ResizeObserver(updateNavWidth);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [updateNavWidth, isAuthenticated]);

  useEffect(() => {
    const handleDocumentMouseDown = (event: MouseEvent) => {
      const el = navRef.current;
      if (!el) return;

      const target = event.target as Node | null;

      // If click is outside the navbar, close the navbar
      if (target && el.contains(target)) {
        return;
      }

      setOpen(false);
    };

    document.addEventListener("mousedown", handleDocumentMouseDown);
    return () => {
      document.removeEventListener("mousedown", handleDocumentMouseDown);
    };
  });

  const currentLocation: NavbarPage | null =
    navItems.find((item) => item.destination === location.pathname)?.page ||
    null;

  const unreadNotifsForPage = useMemo((): Record<NavbarPage, number> => {
    return {
      [NavbarPage.Tasks]: todoActions,
      [NavbarPage.Groups]: pendingCommunityInvites.length,
      [NavbarPage.Messages]:
        currentLocation !== NavbarPage.Messages ? unreadMessages : 0,
      [NavbarPage.CurrentActions]: 0,
      [NavbarPage.Activity]: 0,
      [NavbarPage.Information]: 0,
      [NavbarPage.Invite]: 0,
    };
  }, [todoActions, pendingCommunityInvites, unreadMessages, currentLocation]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    if (!isAuthenticated) {
      document.documentElement.style.setProperty("--nav-width", "0px");
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
      <aside
        id="side-nav"
        className={cn(
          "fixed top-0 left-0 h-screen w-screen sm:w-[clamp(14rem,18vw,17rem)]",
          whiteBackground ? "bg-white" : "bg-page",
          success && "bg-green text-white",
          "flex flex-col",
          !noBorder && "border-r border-zinc-200",
          collapsed && "md:border-r-transparent",
          "z-30 overflow-y-auto",
          // The collapsed rail's logo overhangs the top bar, which takes
          // md:z-35 while immersive, so the rail stays a step above it.
          collapsed && "md:w-[4.75rem] md:overflow-visible md:z-36",
          "md:shadow-none",
          open ? "translate-x-0" : "-translate-x-full md:translate-x-0",
          REDUCED_MOTION,
        )}
        style={RAIL_STYLE}
        ref={navRef}
      >
        {/* The rail's stroke starts below the top band, clear of the logo. */}
        {collapsed && (
          <span
            aria-hidden
            className={cn(
              "absolute -right-px top-[calc(var(--navbar-top-bar-height)-1px)] bottom-0 hidden w-px bg-zinc-200 md:block",
              success && "opacity-0",
              REDUCED_MOTION,
            )}
            style={STROKE_STYLE}
          />
        )}
        {/* Close button on mobile */}
        <div className="md:hidden flex justify-end p-4">
          <button
            onClick={() => setOpen(false)}
            className="text-zinc-500 hover:text-black focus:outline-none text-3xl"
          >
            ✕
          </button>
        </div>

        <div
          className={cn(
            "flex flex-col items-start px-4 py-4 md:pt-0",
            collapsed && "md:min-h-0 md:flex-1",
          )}
        >
          <Link
            to={href("/")}
            className="mb-12 h-sm md:mb-13 md:flex md:h-(--navbar-top-bar-height) md:items-center"
          >
            <p className="font-logotype p-3 text-xl whitespace-nowrap md:py-0">
              The Alliance
            </p>
          </Link>

          <nav
            className={cn(
              "flex flex-col w-full py-4 gap-y-2 text-lg",
              collapsed && "md:min-h-0 md:overflow-x-hidden md:overflow-y-auto",
            )}
          >
            {navItems.map((item) => {
              const badgeLabel = formatBadgeCount(
                unreadNotifsForPage[item.page],
              );
              return (
                <Link
                  key={item.page}
                  to={item.destination}
                  prefetch="render"
                  data-walkthrough={
                    item.page === NavbarPage.Groups
                      ? WalkthroughAnchor.GroupsNav
                      : undefined
                  }
                  className={cn(
                    "px-3 py-1.5 rounded-md flex items-center justify-between w-full pr-2 overflow-hidden",
                    currentLocation === item.page
                      ? "bg-zinc-200/80 text-black"
                      : "text-zinc-700 hover:bg-zinc-100",
                    success &&
                      (currentLocation === item.page
                        ? "bg-white/20 text-white"
                        : "text-white/80 hover:bg-white/10"),
                    REDUCED_MOTION,
                  )}
                  onClick={() => setOpen(false)}
                  title={
                    collapsed
                      ? badgeLabel
                        ? `${item.page} (${badgeLabel})`
                        : item.page
                      : undefined
                  }
                  style={ITEM_RECOLOR_STYLE}
                >
                  <div className="relative flex items-center gap-x-3">
                    {getIcon(item.page, 20)}
                    {collapsed && badgeLabel && (
                      <>
                        <span
                          aria-hidden
                          className={cn(
                            "absolute -top-0.5 left-3.5 hidden size-2 rounded-full md:block",
                            item.page === NavbarPage.Tasks
                              ? "bg-red-500"
                              : "bg-zinc-500",
                          )}
                        />
                        <span className="hidden md:block md:sr-only">
                          {badgeLabel}
                        </span>
                      </>
                    )}
                    <p
                      className={cn(
                        "whitespace-nowrap",
                        collapsed && "md:opacity-0",
                        REDUCED_MOTION,
                      )}
                      style={LABEL_STYLE}
                    >
                      {item.page}
                    </p>
                  </div>
                  {badgeLabel && (
                    <div
                      className={cn(
                        collapsed && "md:hidden",
                        "font-semibold text-xs text-white",
                        "rounded-full px-1",
                        "flex justify-center items-center",
                        "min-w-5 h-5",
                        item.page === NavbarPage.Tasks
                          ? "bg-red-500"
                          : "bg-zinc-500",
                      )}
                    >
                      {badgeLabel}
                    </div>
                  )}
                </Link>
              );
            })}
          </nav>

          <BottomSpacer />
        </div>

        {user?.admin && (
          <a
            href={`${getAdminUrl()}${adminPathFor(location.pathname)}`}
            aria-label="Open in admin panel"
            title="Open in admin panel"
            className="sticky bottom-0 mt-auto self-start p-2 text-zinc-400 hover:text-black"
          >
            <Settings size={16} />
          </a>
        )}
      </aside>
    </>
  );
};

export default NavbarVertical;

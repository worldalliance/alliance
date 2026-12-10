import type { UserDto } from "@alliance/shared/client";
import { thrownStatus } from "@alliance/shared/lib/hey-api";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import { useEffect, useRef, useState } from "react";
import {
  SESSION_CHANGED,
  stopImpersonating,
  ViewedSession,
} from "./useImpersonation";

const barButton =
  "h-[24px] shrink-0 px-2 py-0 text-xs aria-disabled:opacity-60";

const SESSION: Record<
  ViewedSession,
  { notice: string | null; reloadOnly: boolean }
> = {
  [ViewedSession.Open]: { notice: null, reloadOnly: false },
  [ViewedSession.Moved]: {
    notice: "Session changed in another tab.",
    reloadOnly: true,
  },
  [ViewedSession.Ended]: { notice: "Session ended.", reloadOnly: false },
};

export function ImpersonationBar({
  user,
  session,
}: {
  user: UserDto;
  session: ViewedSession;
}) {
  const { notice, reloadOnly } = SESSION[session];
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // True from the start of a change until it fails, so for good once the page
  // is left.
  const leaving = useRef(false);

  const backToAdmin = async () => {
    leaving.current = true;
    setBusy(true);
    setFailed(false);
    const destination = await stopImpersonating(user.id);
    if (destination.ok) {
      window.location.assign(destination.value);
      return;
    }
    if (thrownStatus(destination.error) === SESSION_CHANGED) {
      window.location.reload();
      return;
    }
    console.error("couldn't go back to admin", destination.error);
    leaving.current = false;
    setBusy(false);
    setFailed(true);
  };

  const act = () => {
    if (reloadOnly) window.location.reload();
    else if (!leaving.current) void backToAdmin();
  };

  // The browser's Back can restore this page as it was left, though the session
  // is no longer the member's.
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted && leaving.current) window.location.reload();
    };
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  // Deleting the member ends the session, but not the admin's own.
  useEffect(() => {
    window.addEventListener("auth:unauthorized", act);
    return () => window.removeEventListener("auth:unauthorized", act);
  });

  const label = (() => {
    if (reloadOnly) return "Reload";
    if (busy) return "Going back…";
    return failed ? "Try again" : "Back to admin";
  })();

  return (
    <div
      role="region"
      aria-label="Impersonation"
      data-impersonation-bar
      // A step above the side nav, which is a drawer across the whole page on
      // phones, and above the top bar, which an open task raises to md:z-35.
      className="z-31 in-data-flow-panel:z-36 fixed top-0 left-0 md:left-[var(--nav-width)] right-0 h-(--impersonation-bar-height) bg-amber-500 text-zinc-900 flex flex-row items-center gap-x-2 px-2 text-sm"
    >
      {notice ? (
        <p role="alert" className="min-w-0 flex-1 truncate font-semibold">
          {notice}
        </p>
      ) : (
        <div className="flex min-w-0 flex-1 flex-row">
          <span className="truncate">
            <span className="max-sm:sr-only">Viewing as </span>
            <strong>{user.name}</strong>
          </span>
          <span className="shrink-0 whitespace-pre"> #{user.id}</span>
        </div>
      )}
      {failed && !reloadOnly && (
        <p role="alert" className="shrink-0 text-xs font-semibold">
          Couldn&apos;t go back<span className="max-sm:sr-only"> to admin</span>
          .
        </p>
      )}
      <Button
        color={ButtonColor.White}
        className={barButton}
        aria-disabled={busy && !reloadOnly}
        onClick={act}
      >
        {label}
      </Button>
    </div>
  );
}

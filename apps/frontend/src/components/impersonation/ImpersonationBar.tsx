import type { UserDto } from "@alliance/shared/client";
import { thrownStatus } from "@alliance/shared/lib/hey-api";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import { useEffect, useRef, useState } from "react";
import { SESSION_CHANGED, stopImpersonating } from "./useImpersonation";

const barButton =
  "h-[24px] shrink-0 px-2 py-0 text-xs aria-disabled:opacity-60";

export function ImpersonationBar({ user }: { user: UserDto }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // True from the start of a change until it fails, so for good once the page
  // is left.
  const leaving = useRef(false);

  const backToAdmin = async () => {
    if (leaving.current) return;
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
    const ended = () => void backToAdmin();
    window.addEventListener("auth:unauthorized", ended);
    return () => window.removeEventListener("auth:unauthorized", ended);
  });

  return (
    <div
      role="region"
      aria-label="Impersonation"
      data-impersonation-bar
      // A step above the side nav, which is a drawer across the whole page on
      // phones, and above the top bar, which an open task raises to md:z-35.
      className="z-31 in-data-flow-panel:z-36 fixed top-0 left-0 md:left-[var(--nav-width)] right-0 h-(--impersonation-bar-height) bg-amber-500 text-zinc-900 flex flex-row items-center gap-x-2 px-2 text-sm"
    >
      <div className="flex min-w-0 flex-1 flex-row">
        <span className="truncate">
          <span className="max-sm:sr-only">Viewing as </span>
          <strong>{user.name}</strong>
        </span>
        <span className="shrink-0 whitespace-pre"> #{user.id}</span>
      </div>
      {failed && (
        <p role="alert" className="shrink-0 text-xs font-semibold">
          Couldn&apos;t go back<span className="max-sm:sr-only"> to admin</span>
          .
        </p>
      )}
      <Button
        color={ButtonColor.White}
        className={barButton}
        aria-disabled={busy}
        onClick={() => void backToAdmin()}
      >
        {busy ? "Going back…" : failed ? "Try again" : "Back to admin"}
      </Button>
    </div>
  );
}

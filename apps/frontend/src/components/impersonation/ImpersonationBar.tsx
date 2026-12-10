import {
  MEMBER_SEARCH_LIMIT,
  MEMBER_SEARCH_MAX_LENGTH,
} from "@alliance/common/impersonation";
import { R, type Result } from "@alliance/common/result";
import type { UserDto } from "@alliance/shared/client";
import { thrownStatus } from "@alliance/shared/lib/hey-api";
import { isProduction } from "@alliance/sharedweb/lib/config";
import { useOutsideClick } from "@alliance/sharedweb/lib/useOutsideClick";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  isSessionRefused,
  SESSION_CHANGED,
  stopImpersonating,
  switchToMember,
  useImpersonationCandidates,
  ViewedSession,
} from "./useImpersonation";

const barButton =
  "h-[24px] shrink-0 px-2 py-0 text-xs aria-disabled:opacity-60";

enum SessionChange {
  Back = "go back to admin",
  Switch = "switch member",
}

const PROGRESS: Record<SessionChange, { back?: string; toggle?: string }> = {
  [SessionChange.Back]: { back: "Going back…" },
  [SessionChange.Switch]: { toggle: "Switching…" },
};

const SESSION: Record<
  ViewedSession,
  { notice: string | null; reloadOnly: boolean; canSwitch: boolean }
> = {
  [ViewedSession.Open]: { notice: null, reloadOnly: false, canSwitch: true },
  [ViewedSession.Moved]: {
    notice: "Session changed in another tab.",
    reloadOnly: true,
    canSwitch: false,
  },
  [ViewedSession.Ended]: {
    notice: "Session ended.",
    reloadOnly: false,
    canSwitch: false,
  },
};

export function ImpersonationBar({
  user,
  session,
}: {
  user: UserDto;
  session: ViewedSession;
}) {
  const { notice, reloadOnly, canSwitch } = SESSION[session];
  // One session change at a time: both write the session cookies and leave
  // the page, so a second would race the first.
  const [pending, setPending] = useState<SessionChange | null>(null);
  const [backFailed, setBackFailed] = useState(false);
  // True from the start of a change until it fails, so for good once the page
  // is left. `pending` lags it by a render, so only this keeps a second out.
  const leaving = useRef(false);
  const endedMeanwhile = useRef(false);
  const main = useRef<HTMLButtonElement>(null);
  const focusMain = useCallback(() => main.current?.focus(), []);

  const leave = async (
    change: SessionChange,
    go: () => Promise<Result<string, unknown>>,
  ): Promise<Result<void, unknown>> => {
    if (leaving.current) return R.success(undefined);
    leaving.current = true;
    endedMeanwhile.current = false;
    setPending(change);
    setBackFailed(false);
    const destination = await go();
    if (destination.ok) {
      window.location.assign(destination.value);
    } else if (thrownStatus(destination.error) === SESSION_CHANGED) {
      window.location.reload();
    } else {
      console.error(`impersonation: couldn't ${change}`, destination.error);
      leaving.current = false;
      setPending(null);
      return destination;
    }
    return R.success(undefined);
  };

  const backToAdmin = async () => {
    const back = await leave(SessionChange.Back, () =>
      stopImpersonating(user.id),
    );
    setBackFailed(!back.ok);
  };

  const switchTo = async (memberId: number): Promise<Result<void, unknown>> => {
    const switched = await leave(SessionChange.Switch, async () =>
      R.map(
        await switchToMember({ from: user.id, to: memberId }),
        () => "/tasks",
      ),
    );
    if (switched.ok || !endedMeanwhile.current) return switched;
    void backToAdmin();
    return R.success(undefined);
  };

  const act = () => {
    if (reloadOnly) window.location.reload();
    else void backToAdmin();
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
    const ended = () => {
      endedMeanwhile.current = leaving.current;
      act();
    };
    window.addEventListener("auth:unauthorized", ended);
    return () => window.removeEventListener("auth:unauthorized", ended);
  });

  const label = (() => {
    if (reloadOnly) return "Reload";
    const progress = pending && PROGRESS[pending].back;
    return progress ?? (backFailed ? "Try again" : "Back to admin");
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
      {backFailed && !reloadOnly && (
        <p role="alert" className="shrink-0 text-xs font-semibold">
          Couldn&apos;t go back<span className="max-sm:sr-only"> to admin</span>
          .
        </p>
      )}
      {canSwitch && !isProduction() && (
        <MemberSwitcher
          currentId={user.id}
          passFocusOn={focusMain}
          pending={pending}
          onChoose={switchTo}
        />
      )}
      <Button
        color={ButtonColor.White}
        className={barButton}
        ref={main}
        aria-disabled={pending !== null && !reloadOnly}
        onClick={act}
      >
        {label}
      </Button>
    </div>
  );
}

type SwitchProps = {
  currentId: number;
  pending: SessionChange | null;
  onChoose: (memberId: number) => Promise<Result<void, unknown>>;
};

function MemberSwitcher({
  passFocusOn,
  ...props
}: SwitchProps & { passFocusOn: () => void }) {
  const switching = props.pending && PROGRESS[props.pending].toggle;
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => {
    setOpen(false);
    setFailure(null);
  }, []);
  const dismiss = () => {
    close();
    toggle.current?.focus();
  };
  const clickedOutside = useCallback(() => {
    if (!open) return;
    close();
    // The click took focus from the panel but landed on nothing that keeps it.
    if (document.activeElement === document.body) toggle.current?.focus();
  }, [open, close]);
  const ref = useOutsideClick(clickedOutside);
  const panelId = useId();

  // The bar drops the switcher once another tab changes the session, and focus
  // would go with it.
  useLayoutEffect(() => {
    const switcher = ref.current;
    return () => {
      if (switcher?.contains(document.activeElement)) passFocusOn();
    };
  }, [ref, passFocusOn]);

  return (
    <div
      ref={ref}
      onKeyDown={(event) => {
        if (!open || event.key !== "Escape") return;
        // Other panels close on any Escape that reaches the window.
        event.stopPropagation();
        // This one cancels an input method's composition.
        if (event.nativeEvent.isComposing) return;
        // An open task closes on an Escape nothing else has handled.
        event.preventDefault();
        dismiss();
      }}
      // The panel covers controls that focus would move on to.
      onBlur={({ currentTarget, relatedTarget }) => {
        if (!open || !relatedTarget) return;
        if (!currentTarget.contains(relatedTarget)) close();
      }}
    >
      <Button
        ref={toggle}
        color={ButtonColor.White}
        className={barButton}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        // Safari gives a clicked button no focus, so closing would lose the
        // field's.
        onClick={() => (open ? dismiss() : setOpen(true))}
      >
        {switching ?? (failure && !open ? "Switch failed" : "Switch")}
      </Button>
      {failure && !open && (
        <p role="alert" className="sr-only">
          {failure}
        </p>
      )}
      {open && (
        <SwitchPanel
          {...props}
          id={panelId}
          failure={failure}
          onFailure={setFailure}
        />
      )}
    </div>
  );
}

const switchFailure = (error: unknown): string => {
  if (isSessionRefused(error))
    return "Couldn't switch. Go back to admin first.";
  if (thrownStatus(error) === 400) return "That account is gone.";
  return "Couldn't switch. Choose the member again.";
};

function SwitchPanel({
  id,
  currentId,
  pending,
  onChoose,
  failure,
  onFailure,
}: SwitchProps & {
  id: string;
  failure: string | null;
  onFailure: (failure: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const { results, error, retry } = useImpersonationCandidates(query);
  const inputId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const refused = isSessionRefused(error);
  const busy = pending !== null;

  const choose = async (memberId: number) => {
    if (busy || memberId === currentId) return;
    onFailure(null);
    const switched = await onChoose(memberId);
    if (switched.ok) return;
    onFailure(switchFailure(switched.error));
    if (thrownStatus(switched.error) !== 400 || !panel.current) return;
    // The member was deleted after the search that offered them, so the row
    // holding focus is about to go.
    if (panel.current.contains(document.activeElement)) input.current?.focus();
    retry();
  };

  const status = (() => {
    const switching = pending && PROGRESS[pending].toggle;
    if (switching) return switching;
    if (!query.trim()) return "Type a name or member number.";
    if (refused) return "Couldn't search. Go back to admin first.";
    if (error) return "Couldn't load members.";
    if (!results) return "Searching…";
    if (results.length === 0) return "No members match.";
    if (results.length >= MEMBER_SEARCH_LIMIT) {
      return `Showing the first ${results.length} members. Type more to narrow them down.`;
    }
    return `Showing ${results.length} ${results.length === 1 ? "member" : "members"}.`;
  })();

  return (
    <div
      ref={panel}
      id={id}
      // Takes focus from a click on its blank space, so Escape still closes it.
      tabIndex={-1}
      // Placed against the bar rather than the toggle, so a narrow screen has
      // room for its full width.
      className="absolute right-2 top-full mt-1 flex max-h-[calc(100dvh-6rem)] w-72 max-w-[calc(100vw-1rem)] flex-col overflow-y-auto rounded-md border border-zinc-200 bg-white p-2 text-zinc-900 shadow-lg outline-hidden"
    >
      <label htmlFor={inputId} className="block text-xs font-semibold">
        Find a member
      </label>
      <input
        ref={input}
        id={inputId}
        autoFocus
        type="search"
        autoComplete="off"
        spellCheck={false}
        maxLength={MEMBER_SEARCH_MAX_LENGTH}
        readOnly={busy}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          onFailure(null);
        }}
        className="mt-1 w-full rounded border border-zinc-500 px-2 py-1 text-[16px]"
      />
      {failure && (
        <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
          {failure}
        </p>
      )}
      <p role="status" className="mt-2 text-xs text-zinc-600">
        {status}
      </p>
      {error && !refused && (
        <Button
          color={ButtonColor.White}
          size="small"
          className="mt-2"
          onClick={() => {
            retry();
            input.current?.focus();
          }}
        >
          Try again
        </Button>
      )}
      {results && results.length > 0 && (
        <ul className="mt-1 max-h-72 min-h-8 overflow-y-auto">
          {results.map((member) => (
            <li key={member.id}>
              <button
                type="button"
                aria-disabled={busy || member.id === currentId}
                aria-current={member.id === currentId || undefined}
                onClick={() => void choose(member.id)}
                className="flex w-full flex-row justify-between gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-zinc-100 aria-disabled:opacity-60"
              >
                <span className="min-w-0 break-words">
                  {member.name}
                  {member.id === currentId && " (viewing)"}
                </span>
                <span className="shrink-0 text-zinc-600">#{member.id}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

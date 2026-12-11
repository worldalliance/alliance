import {
  MEMBER_SEARCH_LIMIT,
  MEMBER_SEARCH_MAX_LENGTH,
} from "@alliance/common/impersonation";
import type { Result } from "@alliance/common/result";
import { thrownStatus } from "@alliance/shared/lib/hey-api";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import { useId, useRef, useState } from "react";
import {
  isSessionRefused,
  type SearchMembers,
  useMemberSearch,
} from "./useImpersonation";

/** Finds a member by name or number and hands over the one picked. */
export function MemberSearch({
  searchMembers,
  refusal,
  currentId,
  busy,
  progress,
  onChoose,
  describeFailure,
  failure,
  onFailure,
}: {
  searchMembers: SearchMembers;
  /** What to say when the server refuses the session, which no retry helps. */
  refusal?: string;
  currentId?: number;
  busy: boolean;
  progress?: string | null;
  onChoose: (memberId: number) => Promise<Result<void, unknown>>;
  describeFailure: (error: unknown) => string;
  failure: string | null;
  onFailure: (failure: string | null) => void;
}) {
  const [query, setQuery] = useState("");
  const { results, error, retry } = useMemberSearch(query, searchMembers);
  const inputId = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const refused = refusal !== undefined && isSessionRefused(error);

  const choose = async (memberId: number) => {
    if (busy || memberId === currentId) return;
    onFailure(null);
    const chosen = await onChoose(memberId);
    if (chosen.ok) return;
    onFailure(describeFailure(chosen.error));
    if (thrownStatus(chosen.error) !== 400 || !root.current) return;
    // The member was deleted after the search that offered them, so the row
    // holding focus is about to go.
    if (root.current.contains(document.activeElement)) input.current?.focus();
    retry();
  };

  const status = (() => {
    if (progress) return progress;
    if (!query.trim()) return "Type a name or member number.";
    if (refused) return refusal;
    if (error) return "Couldn't load members.";
    if (!results) return "Searching…";
    if (results.length === 0) return "No members match.";
    if (results.length >= MEMBER_SEARCH_LIMIT) {
      return `Showing the first ${results.length} members. Type more to narrow them down.`;
    }
    return `Showing ${results.length} ${results.length === 1 ? "member" : "members"}.`;
  })();

  return (
    <div ref={root} className="flex flex-col">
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

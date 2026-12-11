import { R, type Result } from "@alliance/common/result";
// eslint-disable-next-line api-client/named-hooks-only -- auth and session flow, which no query cache holds
import {
  passwordlessLoginAsAdmin,
  passwordlessLoginAsMember,
  passwordlessLoginMembers,
} from "@alliance/shared/client";
import { thrownStatus } from "@alliance/shared/lib/hey-api";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import { useId, useRef, useState } from "react";
import { MemberSearch } from "../components/impersonation/MemberSearch";
import type { SearchMembers } from "../components/impersonation/useImpersonation";
import { ACCOUNT_BUTTON } from "./chrome";

const searchMembers: SearchMembers = ({ query, signal }) =>
  passwordlessLoginMembers({
    body: { query },
    signal,
    throwOnError: true,
  }).then(({ data }) => data.candidates);

enum LoginAs {
  Admin = "admin",
  Member = "member",
}

const memberFailure = (error: unknown): string =>
  thrownStatus(error) === 400
    ? "That account is gone."
    : "Couldn't log in. Choose the member again.";

/** Login for a deployment only the team can reach, such as thursday. */
export function PasswordlessLogin({
  onLoggedIn,
}: {
  onLoggedIn: () => Promise<void>;
}) {
  const [pending, setPending] = useState<LoginAs | null>(null);
  // `pending` lags a click by a render, so only this keeps a second login out.
  const busy = useRef(false);
  const [adminFailed, setAdminFailed] = useState(false);
  const [searching, setSearching] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);
  const searchId = useId();

  const logIn = async (
    as: LoginAs,
    request: () => Promise<unknown>,
  ): Promise<Result<void, unknown>> => {
    if (busy.current) return R.success(undefined);
    busy.current = true;
    setPending(as);
    setAdminFailed(false);
    setMemberError(null);
    const loggedIn = await R.fromPromise(
      request().then(onLoggedIn),
      (error: unknown) => error,
    );
    if (!loggedIn.ok) console.error(`couldn't log in as ${as}`, loggedIn.error);
    busy.current = false;
    setPending(null);
    return loggedIn;
  };

  const asAdmin = async () => {
    const loggedIn = await logIn(LoginAs.Admin, () =>
      passwordlessLoginAsAdmin({ throwOnError: true }),
    );
    setAdminFailed(!loggedIn.ok);
  };

  return (
    <div className="flex flex-col gap-3">
      <Button
        color={ButtonColor.Black}
        className={`${ACCOUNT_BUTTON} aria-disabled:opacity-60`}
        aria-disabled={pending !== null}
        onClick={() => void asAdmin()}
      >
        {pending === LoginAs.Admin ? "Logging in…" : "Continue as admin"}
      </Button>
      {adminFailed && (
        <p role="alert" className="text-sm font-medium text-red-600">
          Couldn&apos;t log in. Try again.
        </p>
      )}
      <Button
        color={ButtonColor.White}
        className={ACCOUNT_BUTTON}
        aria-expanded={searching}
        aria-controls={searching ? searchId : undefined}
        onClick={() => {
          setSearching(!searching);
          setMemberError(null);
        }}
      >
        Log in as a member
      </Button>
      {searching && (
        <div
          id={searchId}
          className="rounded-md border border-zinc-200 bg-white p-3 text-zinc-900"
        >
          <MemberSearch
            searchMembers={searchMembers}
            busy={pending !== null}
            progress={pending === LoginAs.Member ? "Logging in…" : null}
            onChoose={(userId) =>
              logIn(LoginAs.Member, () =>
                passwordlessLoginAsMember({
                  path: { userId },
                  throwOnError: true,
                }),
              )
            }
            describeFailure={memberFailure}
            failure={memberError}
            onFailure={setMemberError}
          />
        </div>
      )}
    </div>
  );
}

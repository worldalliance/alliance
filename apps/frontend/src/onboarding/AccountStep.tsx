import { OAuthIntent } from "@alliance/common/oauth";
import {
  REVIEW_ACCOUNT_MESSAGE,
  REVIEW_SIGN_IN_FAILED_PARAM,
  REVIEW_SIGN_IN_UNAVAILABLE_MESSAGE,
} from "@alliance/common/review-account";
import { ACCOUNT_MOVED_MESSAGE, ALLIANCE_DOMAIN } from "@alliance/common/url";
// eslint-disable-next-line api-client/named-hooks-only -- auth and session flow, which no query cache holds
import { authForgotPassword, authLogin } from "@alliance/shared/client";
import { forgotPassword as forgotPasswordCopy } from "@alliance/shared/lib/copy";
import { readPosthogContext } from "@alliance/shared/lib/posthog-request";
import {
  INVITE_REFUSAL_HEADING,
  useInvite,
} from "@alliance/shared/lib/useInvite";
import { cn } from "@alliance/shared/styles/util";
import { useAppOrigin } from "@alliance/sharedweb/lib/appOrigin";
import {
  getBaseUrl,
  offersPasswordlessLogin,
} from "@alliance/sharedweb/lib/config";
import {
  newDomainUrl,
  redirectAlreadyTried,
  redirectToNewDomain,
} from "@alliance/sharedweb/lib/domainMigration";
import { oauthStartUrl } from "@alliance/sharedweb/lib/oauth";
import { useStripSearchParams } from "@alliance/sharedweb/lib/useStripSearchParams";
import { AvatarProfile } from "@alliance/sharedweb/ui/Avatar";
import Button, { ButtonColor } from "@alliance/sharedweb/ui/Button";
import OAuthButtons from "@alliance/sharedweb/ui/OAuthButtons";
import posthog from "posthog-js";
import { useState, type FormEvent, type ReactNode } from "react";
import { href, Link, useLocation, useNavigate } from "react-router";
import { z } from "zod";
import { useAuth } from "../lib/AuthContext";
import { getApiUrl } from "../lib/config";
import { posthogRequestContext } from "../lib/posthogRequestContext";
import { signInOnStaging } from "../lib/reviewSignIn";
import { WAITLIST_HREF } from "../site/links";
import {
  ACCOUNT_BUTTON,
  ACCOUNT_FIELD,
  EmailDivider,
  riseStyle,
} from "./chrome";
import { PasswordlessLogin } from "./PasswordlessLogin";
import { clearDraft } from "./useOnboardingDraft";

const REVIEW_FAILURE_PARAMS = [REVIEW_SIGN_IN_FAILED_PARAM];

const handedNotice = z.object({ message: z.string() });

/** The navigation state a page sends to `/login` to show under the fields. */
export type LoginNotice = z.infer<typeof handedNotice>;

function credentialsFrom(form: HTMLFormElement) {
  const data = new FormData(form);
  return {
    email: String(data.get("email") ?? ""),
    password: String(data.get("password") ?? ""),
  };
}

export function AccountStep({
  email,
  onEmailChange,
  password,
  onPasswordChange,
  onCreateAccount,
  redirectAfterLogin,
  startInLogin,
  referralCode,
  providerError,
}: {
  email: string;
  onEmailChange: (email: string) => void;
  password: string;
  onPasswordChange: (password: string) => void;
  onCreateAccount: () => void;
  redirectAfterLogin: string;
  /** `/login` opens straight onto the password field. */
  startInLogin: boolean;
  referralCode: string | null;
  providerError: string | null;
}) {
  const { onLogin } = useAuth();
  const navigate = useNavigate();
  const {
    refusal: inviteRefusal,
    pending: invitePending,
    unresolved: inviteUnresolved,
    inviter,
    campaignInvite,
  } = useInvite(referralCode);
  // A code that names nothing cannot create an account, and the server only
  // says so after the provider round-trip. Refusing it here costs the member
  // the trip rather than the whole journey.
  const inviteOnly =
    !referralCode || inviteRefusal !== null || inviteUnresolved;
  // An invite in the URL is a way in, so logging in offers the sign-up screen
  // it came from rather than sending the member off to ask for another invite.
  const canSignUp =
    !!referralCode && inviteRefusal === null && !inviteUnresolved;
  const [loggingIn, setLoggingIn] = useState(startInLogin);
  const [error, setError] = useState<ReactNode>(null);
  const location = useLocation();
  const [notice, setNotice] = useState<string | null>(() => {
    const handed = handedNotice.safeParse(location.state);
    return handed.success ? handed.data.message : null;
  });
  const [reviewFailure, setReviewFailure] = useState(() =>
    new URLSearchParams(location.search).has(REVIEW_SIGN_IN_FAILED_PARAM)
      ? REVIEW_SIGN_IN_UNAVAILABLE_MESSAGE
      : null,
  );
  useStripSearchParams(REVIEW_FAILURE_PARAMS);
  const [pending, setPending] = useState(false);
  const passwordless = loggingIn && offersPasswordlessLogin();
  const showForm = loggingIn || (!inviteOnly && !invitePending);
  const alert = providerError ?? reviewFailure;

  // Back into the flow rather than to the app, so a new account still passes
  // through the agreement.
  const origin = useAppOrigin(getBaseUrl());
  const oauthReturnTo = (() => {
    const url = new URL(`${origin}${href("/onboarding")}`);
    if (referralCode) url.searchParams.set("ref", referralCode);
    return url.toString();
  })();

  const heading = loggingIn
    ? "Log into your account"
    : inviteRefusal
      ? INVITE_REFUSAL_HEADING[inviteRefusal]
      : inviteUnresolved
        ? "This invite link isn’t valid."
        : inviteOnly
          ? "The Alliance is invite-only."
          : "Create an account";

  // Password managers write .value without React onChange, so the fields stay
  // uncontrolled and submit reads the form instead of React state.
  const syncFromForm = (form: HTMLFormElement) => {
    const next = credentialsFrom(form);
    onEmailChange(next.email);
    onPasswordChange(next.password);
    return next;
  };

  const enter = async () => {
    clearDraft();
    await onLogin();
    navigate(redirectAfterLogin);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const next = syncFromForm(e.currentTarget);
    setError(null);
    setNotice(null);
    setReviewFailure(null);

    if (!loggingIn) {
      if (inviteOnly) return;
      onCreateAccount();
      return;
    }

    setPending(true);
    const res = await authLogin({
      body: { email: next.email, password: next.password, mode: "cookie" },
    });
    if (res.response.ok) {
      await enter();
      return;
    }
    if (res.error?.message === ACCOUNT_MOVED_MESSAGE) {
      const target = {
        hostname: window.location.hostname,
        pathname: window.location.pathname,
        search: window.location.search,
        hash: "",
      };
      if (redirectAlreadyTried(new Date())) {
        setError(
          <>
            We tried to send you to {ALLIANCE_DOMAIN} and you ended up back
            here, so we&apos;ve stopped trying.{" "}
            <a className="underline" href={newDomainUrl(target)}>
              Log in at {ALLIANCE_DOMAIN}
            </a>
            , and update the bookmark or saved password that brought you here.
          </>,
        );
        setPending(false);
        return;
      }
      clearDraft();
      redirectToNewDomain(target, new Date());
      return;
    }
    if (res.error?.message === REVIEW_ACCOUNT_MESSAGE) {
      clearDraft();
      signInOnStaging(next);
      return;
    }
    setError("Invalid email or password");
    setPending(false);
  };

  const handleForgotPassword = async (form: HTMLFormElement) => {
    if (pending) return;
    const nextEmail = syncFromForm(form).email;
    if (!nextEmail) {
      setNotice(forgotPasswordCopy.emailRequired.message);
      return;
    }
    setError(null);
    setPending(true);
    const res = await authForgotPassword({ body: { email: nextEmail } });
    setNotice(res.error ? null : forgotPasswordCopy.sendSuccess.message);
    if (res.error) setError(forgotPasswordCopy.sendError);
    setPending(false);
  };

  return (
    <div
      id="create-account"
      className={cn(
        "flex h-dvh flex-col lg:w-1/2",
        passwordless ? "overflow-y-auto" : "overflow-hidden",
      )}
    >
      <div
        className={cn(
          "flex flex-1 flex-col items-center justify-center px-5 pt-24 pb-6 sm:px-8",
          passwordless ? "shrink-0" : "min-h-0",
        )}
      >
        <div className="ob-rise w-full max-w-[22rem]" style={riseStyle(0)}>
          <h1 className="text-center text-2xl font-semibold text-black sm:text-3xl">
            {heading}
          </h1>
          {inviter && (
            <div className="mt-3 flex flex-row items-center justify-center gap-x-2 text-base text-zinc-500">
              <AvatarProfile
                pfp={inviter.profilePicture}
                size="override"
                alt=""
                className="size-6 shrink-0 rounded-[5px]"
              />
              <span>
                <span className="font-medium text-black">
                  {inviter.displayName}
                </span>{" "}
                invited you to the Alliance
              </span>
            </div>
          )}
          {campaignInvite && (
            <div className="mt-3 flex flex-row items-center justify-center gap-x-2 text-center text-base text-zinc-500">
              {campaignInvite.picture && (
                <AvatarProfile
                  pfp={campaignInvite.picture}
                  size="override"
                  alt=""
                  className="size-6 shrink-0 rounded-[5px]"
                />
              )}
              <span>{campaignInvite.description}</span>
            </div>
          )}
          {alert && (
            <p className="mt-6 text-sm font-medium text-red-600" role="alert">
              {alert}
            </p>
          )}
          {showForm && (
            <div className="mt-8">
              {passwordless && (
                <div className="mb-3 flex flex-col gap-3">
                  <PasswordlessLogin onLoggedIn={enter} />
                  <EmailDivider label="Or test the members’ login" />
                </div>
              )}
              <div className="mb-3 flex flex-col gap-3">
                <OAuthButtons
                  verb={loggingIn ? "Log in with" : "Sign up with"}
                  hrefFor={(provider) =>
                    oauthStartUrl({
                      apiUrl: getApiUrl(),
                      provider,
                      intent: OAuthIntent.Authenticate,
                      returnTo: oauthReturnTo,
                      referralCode,
                      posthog: readPosthogContext(() =>
                        posthogRequestContext(posthog),
                      ),
                    })
                  }
                />
                <EmailDivider />
              </div>
              <form
                onSubmit={handleSubmit}
                onInput={(e: FormEvent<HTMLFormElement>) =>
                  syncFromForm(e.currentTarget)
                }
                className="flex flex-col gap-3"
              >
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="Email"
                  defaultValue={email}
                  className={ACCOUNT_FIELD}
                  aria-label="Email"
                />
                <input
                  name="password"
                  type="password"
                  required
                  autoComplete={loggingIn ? "current-password" : "new-password"}
                  placeholder="Password"
                  defaultValue={password}
                  className={ACCOUNT_FIELD}
                  aria-label="Password"
                />
                {error && (
                  <p className="text-sm font-medium text-red-600" role="alert">
                    {error}
                  </p>
                )}
                {notice && <p className="text-sm text-zinc-600">{notice}</p>}
                <Button
                  type="submit"
                  color={ButtonColor.Black}
                  className={ACCOUNT_BUTTON}
                  disabled={pending}
                  withArrow
                >
                  {loggingIn ? "Log in" : "Get started"}
                </Button>
                {loggingIn && (
                  <button
                    type="button"
                    onClick={(e) => {
                      const form = e.currentTarget.form;
                      if (form) void handleForgotPassword(form);
                    }}
                    disabled={pending}
                    className="text-sm text-[var(--site-link)] hover:underline disabled:opacity-60"
                  >
                    {forgotPasswordCopy.prompt}
                  </button>
                )}
              </form>
            </div>
          )}
          <p className="mt-4 text-center text-sm text-zinc-600">
            {loggingIn
              ? "Don’t have an account? "
              : "Already have an account? "}
            {loggingIn && !canSignUp ? (
              <Link
                to={WAITLIST_HREF}
                className="font-medium text-black underline underline-offset-2"
              >
                Join the waitlist
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setLoggingIn(!loggingIn);
                  setError(null);
                  setNotice(null);
                }}
                className="font-medium text-black underline underline-offset-2"
              >
                {loggingIn ? "Create an account" : "Log in"}
              </button>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

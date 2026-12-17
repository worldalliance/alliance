import { z } from "zod";
import {
  OAUTH_PROVIDER_LABEL,
  OAuthError,
  oauthErrorMessage,
  type OAuthProvider,
} from "./oauth";

export const KORA_PROJECT_PATH = "/projects/safer-chatbots-for-children";

export const KORA_REVIEW_PATH = `${KORA_PROJECT_PATH}/review`;

/** A Kora review action's own review page, without the project's navigation; the mobile app shows it in a WebView. */
export const koraActionReviewPath = (actionId: number) =>
  `/actions/${actionId}/review`;

/** Opens the action's review page on the extra review `POST kora/review/more` started, instead of the action's own. */
export const KORA_MORE_PARAM = "more";

export const koraActionMorePath = (actionId: number) =>
  `${koraActionReviewPath(actionId)}?${KORA_MORE_PARAM}`;

/** Marks a review page opened by a mobile app that can open the member's next task from it, so older apps never show a card that does nothing. */
export const KORA_NEXT_TASK_PARAM = "next_task";

export const koraReviewOpensNextTask = (path: string) =>
  `${path}${path.includes("?") ? "&" : "?"}${KORA_NEXT_TASK_PARAM}`;

const taskMessage = (prefix: string) => ({
  message: (actionId: number) => `${prefix}${actionId}`,
  schema: z
    .string()
    .regex(new RegExp(`^${prefix}\\d+$`))
    .transform((message) => Number(message.slice(prefix.length))),
});

/** A finished review page names the task its next-task card will open, for the mobile app to draw; the card shows once the app answers with `KORA_BELOW_READY_EVENT`. */
export const koraNextTask = taskMessage("kora_next_task:");

/** The review page asks the mobile app to open another of the member's tasks in its place. */
export const koraOpenTask = taskMessage("kora_open_task:");

/** The event the mobile app dispatches on a review page's window once it has drawn the page the end of the review leads to, with `koraBelowReadySchema` as its `detail`. */
export const KORA_BELOW_READY_EVENT = "kora:below-ready";

export const koraBelowReadySchema = z.object({
  /** The message that named the page. */
  message: z.string(),
  /** Whether the member has seen the app's swipe hint, whose record the page shares. */
  swipeHintSeen: z.boolean(),
});
export type KoraBelowReady = z.infer<typeof koraBelowReadySchema>;

/** What a review page tells the mobile app, when the app's WebView shows it. */
export enum KoraWebViewMessage {
  /** The page shows its own close button, so the app hides its own. */
  Ready = "kora_ready",
  /** The page that did is gone, such as by a redirect, so the app shows its own again. */
  Gone = "kora_gone",
  Close = "kora_close",
  /** The page took the app's close request and handles it itself, so the app stops waiting to close on its own. The page posts `Close` only if it closes. */
  CloseHandled = "kora_close_handled",
  /** The member has seen the intro, so the review opens without it from now on. */
  IntroSeen = "kora_intro_seen",
  /** The finished review leaves the member no task, so the app draws their tasks page beneath it and answers as for `koraNextTask`. */
  NextHome = "kora_next_home",
  /** The page has swept itself away over the tasks page, so the app goes there. */
  GoHome = "kora_go_home",
  /** The page has shown the swipe hint, so the app doesn't show it again. */
  HintShown = "kora_hint_shown",
}

/** The event the mobile app dispatches on a review page's window, as by Android's back button, asking the page to leave fullscreen video, or else to save and close. */
export const KORA_CLOSE_REQUEST_EVENT = "kora:close-request";

/** How long a review page waits for its save before it stops waiting and asks the member whether to close without it. */
export const KORA_CLOSE_SAVE_TIMEOUT_MS = 5000;

export enum KoraProjectStatus {
  Pending = "pending",
  Active = "active",
  Closed = "closed",
}

export const KORA_ACTIVE_NEEDS_TRANSCRIPTS =
  "Upload transcripts before making the project active.";

export const KORA_UPLOAD_NEEDS_TRANSCRIPTS = "Choose the transcripts file.";

export const KORA_NOTIFY_NEEDS_ACTIVE =
  "Make the project active before notifying the waitlist.";

/** Where a reviewer is: reviewing an assignment, finished, out of transcripts, or before the project is active. */
export enum KoraReviewPhase {
  Reviewing = "reviewing",
  Finished = "finished",
  NoneLeft = "none_left",
  NotActive = "not_active",
}

export enum KoraReviewStatus {
  Pending = "pending",
  Done = "done",
  OptedOut = "opted_out",
  /** Left unfinished past the release window, so it went back to the pool and out of the assignment. */
  Released = "released",
}

/**
 * Whether a transcript with this status counts toward its assignment's budget,
 * size and progress. An opted-out one stays in the saved export, which keeps
 * the skip, but is out of the assignment like a released one.
 */
export const KORA_IN_ASSIGNMENT: Record<KoraReviewStatus, boolean> = {
  [KoraReviewStatus.Pending]: true,
  [KoraReviewStatus.Done]: true,
  [KoraReviewStatus.OptedOut]: false,
  [KoraReviewStatus.Released]: false,
};

export const KORA_STATUSES_IN_ASSIGNMENT = Object.values(
  KoraReviewStatus,
).filter((s) => KORA_IN_ASSIGNMENT[s]);

/** A row on the participant's home base: an offered user-batch, or one of their assignments. */
export enum KoraUserBatchStatus {
  Ready = "ready",
  Open = "open",
  Done = "done",
  Closed = "closed",
}

export enum KoraBatchEventKind {
  Upload = "upload",
  Retire = "retire",
  Reactivate = "reactivate",
  Delete = "delete",
  AssignmentCompleted = "assignment_completed",
}

/** The `error` field of a refused Kora participant request, for clients to branch on. */
export enum KoraError {
  SignupExpired = "kora_signup_expired",
  ProjectClosed = "kora_project_closed",
}

export const KORA_SIGNUPS_CLOSED =
  "The project has closed, so it isn’t taking new sign-ups.";

/** The member copy for some errors mentions invites and member accounts, which participants have neither of. */
export function koraOAuthErrorMessage(
  provider: OAuthProvider,
  error: OAuthError,
): string {
  switch (error) {
    case OAuthError.Cancelled:
    case OAuthError.Failed:
    case OAuthError.Expired:
    case OAuthError.NotConfigured:
      return oauthErrorMessage(provider, error);
    case OAuthError.EmailNotVerified:
      return `${OAUTH_PROVIDER_LABEL[provider]} hasn’t verified that email address. Continue with your email or mobile number instead.`;
    // Kora sign-in fails with NoAccount only for a new participant while the project is closed.
    case OAuthError.NoAccount:
      return KORA_SIGNUPS_CLOSED;
    case OAuthError.ClaimedByAnotherAccount:
    case OAuthError.InviteRequired:
    case OAuthError.LastSignInMethod:
    case OAuthError.ProviderAlreadyConnected:
    case OAuthError.ReviewAccount:
      return oauthErrorMessage(provider, OAuthError.Failed);
    default:
      throw new Error(`unknown oauth error: ${error satisfies never}`);
  }
}

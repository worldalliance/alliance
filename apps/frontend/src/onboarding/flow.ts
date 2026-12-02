import { href } from "react-router";

export enum OnboardingStep {
  Account = "account",
  Community = "community",
  Commitment = "commitment",
  Scale = "scale",
  Agreement = "agreement",
  Phone = "phone",
  MobileApp = "mobile-app",
}

export enum PanelTone {
  Navy = "navy",
  Green = "green",
}

export const STEP_ORDER: OnboardingStep[] = [
  OnboardingStep.Account,
  OnboardingStep.Community,
  OnboardingStep.Commitment,
  OnboardingStep.Scale,
  OnboardingStep.Agreement,
  OnboardingStep.Phone,
  // App-download screen is out of the flow.
  // OnboardingStep.MobileApp,
];

export const PROGRESS_SEGMENTS = 5;

/** The phone and app screens tie: one step, two screens. */
export const FILLED_SEGMENTS: Record<OnboardingStep, number> = {
  [OnboardingStep.Account]: 0,
  [OnboardingStep.Community]: 1,
  [OnboardingStep.Commitment]: 2,
  [OnboardingStep.Scale]: 3,
  [OnboardingStep.Agreement]: 4,
  [OnboardingStep.Phone]: 5,
  [OnboardingStep.MobileApp]: 5,
};

export const STEP_TONE: Record<OnboardingStep, PanelTone> = {
  [OnboardingStep.Account]: PanelTone.Navy,
  [OnboardingStep.Community]: PanelTone.Navy,
  [OnboardingStep.Commitment]: PanelTone.Navy,
  [OnboardingStep.Scale]: PanelTone.Navy,
  [OnboardingStep.Agreement]: PanelTone.Navy,
  [OnboardingStep.Phone]: PanelTone.Navy,
  [OnboardingStep.MobileApp]: PanelTone.Green,
};

export const STEP_EYEBROW: Record<OnboardingStep, string | null> = {
  [OnboardingStep.Account]: null,
  [OnboardingStep.Community]: "What is the Alliance?",
  [OnboardingStep.Commitment]: "What is the Alliance?",
  [OnboardingStep.Scale]: "What is the Alliance?",
  [OnboardingStep.Agreement]: "Membership Agreement",
  [OnboardingStep.Phone]: "Notifications",
  [OnboardingStep.MobileApp]: "The Alliance",
};

/** Where the phone step sends a member the platform sent to it. */
export const CONTINUE_PARAM = "continue";

export function phoneStepHref(continueTo: string): string {
  const params = new URLSearchParams({
    step: OnboardingStep.Phone,
    [CONTINUE_PARAM]: continueTo,
  });
  return `${href("/onboarding")}?${params}`;
}

const PHONE_STEP_DEFERRED_KEY = "alliance:phone-step-deferred";

/** Lets a member whose number was refused into the platform until the tab closes. */
export function deferPhoneStep(userId: number) {
  sessionStorage.setItem(PHONE_STEP_DEFERRED_KEY, String(userId));
}

export function isPhoneStepDeferred(userId: number): boolean {
  return sessionStorage.getItem(PHONE_STEP_DEFERRED_KEY) === String(userId);
}

const TOUR_OWED_KEY = "alliance:tour-owed";

/**
 * Set at Join for the member who joined, so they still get the tour if they
 * leave at the phone step and the platform sends them back to it, and nobody
 * else who signs in on this browser does.
 */
export function oweTour(userId: number) {
  localStorage.setItem(TOUR_OWED_KEY, String(userId));
}

export function takeOwedTour(userId: number | undefined): boolean {
  const owed =
    userId !== undefined &&
    localStorage.getItem(TOUR_OWED_KEY) === String(userId);
  if (owed) localStorage.removeItem(TOUR_OWED_KEY);
  return owed;
}

/**
 * BACKCOMPAT(onboarding-minutes): a link or signup draft on the removed
 * "minutes" step goes on to the agreement, the step after it. Remove once
 * DRAFT_TTL_MS has passed since production first ran the build without it.
 */
export const withoutRemovedStep = <T>(step: T): T | OnboardingStep =>
  step === "minutes" ? OnboardingStep.Agreement : step;

export function isOnboardingStep(
  value: string | null,
): value is OnboardingStep {
  return STEP_ORDER.some((step) => step === value);
}

/**
 * The download prompt is the last screen, and only where an app store link is
 * any use. Everywhere else the flow ends at the phone step and hands straight
 * over to the walkthrough.
 */
export const MOBILE_WEB_QUERY = "(max-width: 767px)";

export function stepAfter(step: OnboardingStep): OnboardingStep | null {
  return STEP_ORDER[STEP_ORDER.indexOf(step) + 1] ?? null;
}

export function stepBefore(step: OnboardingStep): OnboardingStep | null {
  const index = STEP_ORDER.indexOf(step);
  return index > 0 ? STEP_ORDER[index - 1] : null;
}

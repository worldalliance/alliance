export enum OnboardingStep {
  Account = "account",
  Community = "community",
  Commitment = "commitment",
  Scale = "scale",
  Agreement = "agreement",
}

export enum PanelTone {
  Navy = "navy",
  Photo = "photo",
}

// The narrative screens and the agreement are off: logging in goes straight to
// the platform. `?step=` still opens each one in a development build.
export const STEP_ORDER: OnboardingStep[] = [
  OnboardingStep.Account,
  // OnboardingStep.Community,
  // OnboardingStep.Commitment,
  // OnboardingStep.Scale,
  // OnboardingStep.Agreement,
];

export const PROGRESS_SEGMENTS = 4;

/** The agreement and the welcome tie: one step, two screens. */
export const FILLED_SEGMENTS: Record<OnboardingStep, number> = {
  [OnboardingStep.Account]: 0,
  [OnboardingStep.Community]: 1,
  [OnboardingStep.Commitment]: 2,
  [OnboardingStep.Scale]: 3,
  [OnboardingStep.Agreement]: 4,
};

export const STEP_TONE: Record<OnboardingStep, PanelTone> = {
  [OnboardingStep.Account]: PanelTone.Photo,
  [OnboardingStep.Community]: PanelTone.Navy,
  [OnboardingStep.Commitment]: PanelTone.Navy,
  [OnboardingStep.Scale]: PanelTone.Navy,
  [OnboardingStep.Agreement]: PanelTone.Navy,
};

export const STEP_EYEBROW: Record<OnboardingStep, string | null> = {
  [OnboardingStep.Account]: null,
  [OnboardingStep.Community]: "What is the Alliance?",
  [OnboardingStep.Commitment]: "What is the Alliance?",
  [OnboardingStep.Scale]: "What is the Alliance?",
  [OnboardingStep.Agreement]: "Membership Agreement",
};

export function isOnboardingStep(
  value: string | undefined,
): value is OnboardingStep {
  return Object.values(OnboardingStep).some((step) => step === value);
}

export function stepAfter(step: OnboardingStep): OnboardingStep | null {
  return STEP_ORDER[STEP_ORDER.indexOf(step) + 1] ?? null;
}

export function stepBefore(step: OnboardingStep): OnboardingStep | null {
  const index = STEP_ORDER.indexOf(step);
  return index > 0 ? STEP_ORDER[index - 1] : null;
}

export enum AccountMode {
  SignUp = "sign-up",
  LogIn = "log-in",
}

export const ACCOUNT_HEADING: Record<AccountMode, string> = {
  [AccountMode.SignUp]: "Create your account",
  [AccountMode.LogIn]: "Log in",
};

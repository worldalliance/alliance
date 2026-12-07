import type { UserDto } from "@alliance/shared/client";
import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { OnboardingStep } from "./flow";

/** Sends a member who has already joined on from the flow to `to`. */
export function useJoinedMemberRedirect(params: {
  step: OnboardingStep;
  user: UserDto | undefined;
  authLoading: boolean;
  oauthLanding: boolean;
  /** Join is under way or done this visit, so the member stays for the phone step. */
  joining: boolean;
  to: string;
}) {
  const { step, user, authLoading, oauthLanding, joining, to } = params;
  const navigate = useNavigate();

  // Checked once, as the page loads: an account typed while a joined member's
  // session is still open would otherwise be dropped at Join for that member.
  // A provider landing has its own handling, and the phone step is where the
  // platform sends a joined member who owes a number.
  const arrivalCheckedRef = useRef(false);
  useEffect(() => {
    if (authLoading || arrivalCheckedRef.current) return;
    arrivalCheckedRef.current = true;
    if (oauthLanding || step === OnboardingStep.Phone) return;
    if (user?.hasActiveContract) navigate(to, { replace: true });
  }, [authLoading, oauthLanding, step, user, navigate, to]);

  // Back from the phone step shows a joined member their signed agreement, so
  // only one who arrives at it from elsewhere is sent on.
  const phoneShownRef = useRef(false);
  useEffect(() => {
    if (step === OnboardingStep.Phone) phoneShownRef.current = true;
    if (authLoading || joining || phoneShownRef.current) return;
    if (step === OnboardingStep.Agreement && user?.hasActiveContract) {
      navigate(to, { replace: true });
    }
  }, [authLoading, joining, step, user, navigate, to]);
}

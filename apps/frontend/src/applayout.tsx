import { TaskFlowCompletionProvider } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { TaskFlowReturnProvider } from "@alliance/shared/lib/TaskFlowReturnContext";
import { cn } from "@alliance/shared/styles/util";
import { isStaging } from "@alliance/sharedweb/lib/config";
import Spinner from "@alliance/sharedweb/ui/Spinner";
import { zIndex } from "@alliance/sharedweb/ui/zIndex";
import { useEffect, useRef, useState } from "react";
import {
  href,
  matchPath,
  Navigate,
  Outlet,
  useLocation,
  useNavigate,
  useNavigation,
} from "react-router";
import { ImpersonationBar } from "./components/impersonation/ImpersonationBar";
import { useAuth } from "./lib/AuthContext";
import { isPhoneStepDeferred, phoneStepHref } from "./onboarding/flow";

export function HydrateFallback() {
  return (
    <div className="fixed top-[var(--navbar-top-bar-height)] right-0 bottom-0 left-0 md:left-[var(--nav-width)] flex items-center justify-center bg-page">
      <Spinner size="large" />
    </div>
  );
}

// const authOnlyRoutes = [
//   "/tasks",
//   "/settings",
//   "/profile",
//   "/onboarding",
//   "/members",
// ];

export function isAuthOnly() {
  if (window.location.pathname.includes("/actions/")) {
    return false;
  }
  return true;
}
export default function AppLayout() {
  const {
    isAuthenticated,
    loading: authLoading,
    logout,
    isImpersonation,
    impersonatedPage,
    user,
  } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const navigation = useNavigation();
  // Each request refused after a refused refresh settles, or refused again on
  // retry, reports the session ended.
  const loggingOut = useRef(false);

  const isNavigating = Boolean(navigation.location);

  useEffect(() => {
    if (isAuthenticated) {
      localStorage.setItem("was-logged-in", "true");
    }

    const wasLoggedIn = localStorage.getItem("was-logged-in") === "true";

    const handleUnauthorized = () => {
      if (
        // ImpersonationBar answers: logging out would clear the cookies that
        // give the admin their own session back.
        !impersonatedPage &&
        !window.location.pathname.includes("/login") &&
        !isNavigating &&
        (isAuthOnly() || wasLoggedIn) &&
        !loggingOut.current
      ) {
        loggingOut.current = true;
        console.log("unauthorized, logging out");
        logout();
        navigate(`${href("/login")}?redirect=${window.location.pathname}`);
      }
    };

    window.addEventListener("auth:unauthorized", handleUnauthorized);

    return () => {
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, [
    isAuthenticated,
    authLoading,
    navigate,
    isNavigating,
    logout,
    impersonatedPage,
  ]);

  const [settledMemberId, setSettledMemberId] = useState<number | null>(null);

  if (authLoading) {
    return (
      <div className="fixed top-[var(--navbar-top-bar-height)] right-0 bottom-0 left-0 md:left-[var(--nav-width)] flex items-center justify-center bg-page">
        <Spinner size="large" />
      </div>
    );
  }

  // An admin impersonating a member must not be made to enter one for them.
  const owesNumber =
    !!user?.phoneConfirmationOwed &&
    !isPhoneStepDeferred(user.id) &&
    !isImpersonation;
  // Checked as a member enters the platform, not as they edit: one who
  // clears their number in Settings stays on the page they are using.
  if (user && !owesNumber && settledMemberId !== user.id) {
    setSettledMemberId(user.id);
  }
  // Deleting an account never waits on giving a number, and the app's KORA
  // review WebView shows its review page, since the app asks for no number.
  const phoneStepDue =
    owesNumber &&
    settledMemberId !== user.id &&
    location.pathname !== href("/deleteaccount") &&
    !matchPath("/actions/:id/review", location.pathname);
  if (phoneStepDue && !impersonatedPage) {
    return (
      <Navigate
        to={phoneStepHref(
          `${location.pathname}${location.search}${location.hash}`,
        )}
        replace
      />
    );
  }

  return (
    <TaskFlowReturnProvider>
      {impersonatedPage && (
        <ImpersonationBar
          user={impersonatedPage.member}
          session={impersonatedPage.session}
        />
      )}
      <TaskFlowCompletionProvider>
        {/* Another tab can move an impersonated page to an account that owes a
            number. The bar's Reload takes it to the phone step. */}
        {!phoneStepDue && <Outlet />}
      </TaskFlowCompletionProvider>
      {isStaging() && (
        <div
          className={cn(
            zIndex.nav,
            "fixed top-0 left-0 right-0 h-6 bg-green flex flex-row gap-1",
          )}
        >
          {[...Array(100)].map((_, index) => (
            <span key={index} className="text-white text-sm !font-mono">
              staging
            </span>
          ))}
        </div>
      )}
    </TaskFlowReturnProvider>
  );
}

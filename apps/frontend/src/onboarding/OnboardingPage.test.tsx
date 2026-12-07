import type { UserDto } from "@alliance/shared/client";
import { membershipAgreement } from "@alliance/shared/lib/copy";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router";
import { AuthContext } from "../lib/AuthContext";
import { InviteSessionProvider } from "../site/invite/InviteSession";
import * as landingBodyModule from "../site/sections/LandingBody";
import { testAuthUser } from "../stories/testData";
import { authValue } from "../testing/authValue";
import { OnboardingStep } from "./flow";
import OnboardingPage from "./OnboardingPage";
import {
  agreement,
  confirmPhoneNumber,
  member,
  pathname,
  Search,
  search,
  setUpOnboardingPage,
  step,
  stub,
  visit,
} from "./OnboardingPage.testing";
import * as onboardingPanelModule from "./OnboardingPanel";
import { walkthroughStartHref } from "./walkthrough/steps";

setUpOnboardingPage();

// The provider returns `linked` rather than `signed_up` whenever a user row
// already exists for the address, which is every invited member whose partial
// profile was pre-created.
test("a provider signup onto an existing record still enters the flow", async () => {
  visit("/onboarding?google=linked", member(false));

  await waitFor(() => expect(step()).toBe(OnboardingStep.Community));
});

test("a provider sign-in by someone who still owes the agreement enters the flow", async () => {
  visit("/onboarding?google=signed_in", member(false));

  await waitFor(() => expect(step()).toBe(OnboardingStep.Community));
});

test("a provider sign-in by a member who has entered it goes to the platform", async () => {
  visit("/onboarding?google=signed_in", member(true));

  await waitFor(() => expect(pathname()).toBe("/tasks"));
});

test.each([
  "//elsewhere.example",
  "/%5Celsewhere.example",
  "/%09/elsewhere.example",
  "//%5B",
  "/.//elsewhere.example",
])(
  "a provider sign-in sends a member to no other site, given %s",
  async (target) => {
    visit(`/onboarding?google=signed_in&redirect=${target}`, member(true));

    await waitFor(() => expect(pathname()).toBe("/tasks"));
  },
);

test("a provider sign-in keeps a redirect on this site", async () => {
  visit(
    "/onboarding?google=signed_in&redirect=/actions/5%3Ftab%3D1",
    member(true),
  );

  await waitFor(() => expect(pathname()).toBe("/actions/5"));
  expect(search()).toBe("?tab=1");
});

test("a provider signup walks on from the screen it lands on", async () => {
  visit("/onboarding?google=signed_up");

  await waitFor(() => expect(step()).toBe(OnboardingStep.Community));

  fireEvent.click(screen.getByRole("button", { name: "Continue" }));

  // The whole search string: a spent notice carried forward replays the landing.
  await waitFor(() =>
    expect(search()).toBe(`?step=${OnboardingStep.Commitment}`),
  );
});

test("a provider return shows no sign-up screen while the session loads", () => {
  visit("/onboarding?google=signed_up", undefined, { authLoading: true });

  expect(
    screen.queryByRole("heading", { name: "Create an account" }),
  ).toBeNull();
  expect(localStorage.getItem("alliance:onboarding-draft")).toBeNull();
});

test("a provider return ignores a typed-email draft while the session loads", () => {
  localStorage.setItem(
    "alliance:onboarding-draft",
    JSON.stringify({
      email: "member@example.com",
      password: "",
      step: OnboardingStep.Account,
      referralCode: null,
      savedAt: Date.now(),
    }),
  );
  visit("/onboarding?google=signed_up", undefined, { authLoading: true });

  expect(
    screen.queryByRole("heading", { name: "Create an account" }),
  ).toBeNull();
  expect(step()).not.toBe(OnboardingStep.Account);
});

test("a provider sign-in by a member who has entered it shows no step on the way", () => {
  visit("/onboarding?google=signed_in", member(true), { authLoading: true });

  expect(screen.queryByText("What is the Alliance?")).toBeNull();
  expect(
    screen.queryByRole("heading", { name: "Create an account" }),
  ).toBeNull();
});

test("a provider return never shows Account once the session loads", () => {
  const landingBody = jest.spyOn(landingBodyModule, "LandingBody");
  const settleAuth = visit("/onboarding?google=signed_up", undefined, {
    authLoading: true,
  });
  settleAuth(member(false));

  expect(landingBody).not.toHaveBeenCalled();
});

test("a provider sign-in by a member who has entered it never shows a step", () => {
  const panel = jest.spyOn(onboardingPanelModule, "OnboardingPanel");
  const settleAuth = visit("/onboarding?google=signed_in", undefined, {
    authLoading: true,
  });
  settleAuth(member(true));

  expect(panel).not.toHaveBeenCalled();
});

test("a provider signup keeps its screen once the agreement is signed", async () => {
  const settleAuth = visit("/onboarding?google=signed_up", member(false));
  await waitFor(() => expect(step()).toBe(OnboardingStep.Community));

  settleAuth(member(true));

  expect(screen.getByText("What is the Alliance?")).toBeTruthy();
});

test("a member with an account keeps their place across a reload", async () => {
  visit(`/onboarding?step=${OnboardingStep.Scale}`, testAuthUser);

  await waitFor(() => expect(step()).toBe(OnboardingStep.Scale));
});

test("forgets the tab's invitation once signup has used it", async () => {
  sessionStorage.setItem(
    "alliance:invite",
    JSON.stringify({ explicit: null, saved: "good" }),
  );
  visit("/onboarding?google=linked", member(false));

  await waitFor(() => expect(step()).toBe(OnboardingStep.Community));
  expect(sessionStorage.getItem("alliance:invite")).toBeNull();
});

test("forgets the tab's invitation once email signup has used it", async () => {
  stub.contract = agreement;
  sessionStorage.setItem(
    "alliance:invite",
    JSON.stringify({ explicit: null, saved: "good" }),
  );
  localStorage.setItem(
    "alliance:onboarding-draft",
    JSON.stringify({
      email: "member@example.com",
      password: "a long password",
      step: OnboardingStep.Agreement,
      referralCode: null,
      savedAt: Date.now(),
    }),
  );
  visit(`/onboarding?step=${OnboardingStep.Agreement}`);

  fireEvent.change(await screen.findByLabelText("Sign your full name"), {
    target: { value: "Sam Member" },
  });
  expect(sessionStorage.getItem("alliance:invite")).not.toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Next" }));

  await waitFor(() =>
    expect(sessionStorage.getItem("alliance:invite")).toBeNull(),
  );
});

const agreementLink = `/onboarding?step=${OnboardingStep.Agreement}`;

test("sends someone signed out from an agreement link to log in and back", async () => {
  visit(agreementLink);

  await waitFor(() => expect(pathname()).toBe("/login"));
  expect(new URLSearchParams(search()).get("redirect")).toBe(agreementLink);
});

test("sends a member who has entered the agreement on from its link", async () => {
  visit(agreementLink, member(true));

  await waitFor(() => expect(pathname()).toBe("/tasks"));
});

test("sends a signed-in member who has entered the agreement on from a signup link, before they type a new account", async () => {
  visit("/signup?ref=abc", member(true));

  await waitFor(() => expect(pathname()).toBe("/tasks"));
});

test("keeps a signed-in member who still owes the agreement on signup", async () => {
  visit("/signup?ref=abc", member(false));

  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(pathname()).toBe("/signup");
});

// `/login` and `/onboarding` render the same module, so the page instance
// survives the trip to log in and back.
test("sends a member who has entered the agreement on after logging in from its link", async () => {
  const router = createMemoryRouter(
    [
      {
        element: (
          <InviteSessionProvider>
            <Outlet />
            <Search />
          </InviteSessionProvider>
        ),
        children: [
          { path: "/onboarding", Component: OnboardingPage },
          { id: "login", path: "/login", Component: OnboardingPage },
          { path: "/tasks", element: null },
        ],
      },
    ],
    { initialEntries: [agreementLink] },
  );
  const queryClient = new QueryClient();
  const page = (user: UserDto | undefined) => (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider value={authValue({ user })}>
        <RouterProvider router={router} />
      </AuthContext.Provider>
    </QueryClientProvider>
  );
  const { rerender } = render(page(undefined));
  await waitFor(() => expect(pathname()).toBe("/login"));

  rerender(page(member(true)));
  await act(() => router.navigate(agreementLink));

  await waitFor(() => expect(pathname()).toBe("/tasks"));
});

const withContract = () => {
  stub.contract = agreement;
};

const enterAgreement = async () => {
  fireEvent.change(await screen.findByLabelText("Sign your full name"), {
    target: { value: "Sam Member" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
};

test("starts a member joining for the first time on the walkthrough", async () => {
  withContract();
  visit(agreementLink, member(false));

  await enterAgreement();
  await confirmPhoneNumber();

  await waitFor(() =>
    expect(pathname() + search()).toBe(walkthroughStartHref()),
  );
});

// The app's data router commits Join's navigation after the page has seen the
// agreement turn active, which `MemoryRouter` hides by committing at once.
test("starts a first-time joiner on the walkthrough under the data router", async () => {
  withContract();
  const router = createMemoryRouter(
    [
      {
        element: (
          <InviteSessionProvider>
            <Outlet />
            <Search />
          </InviteSessionProvider>
        ),
        children: [
          { path: "/onboarding", Component: OnboardingPage },
          { path: "/tasks", element: null },
        ],
      },
    ],
    { initialEntries: [agreementLink] },
  );
  const queryClient = new QueryClient();
  const page = (user: UserDto) => (
    <QueryClientProvider client={queryClient}>
      <AuthContext.Provider
        value={{
          ...authValue({ user }),
          onLogin: async () => rerender(page(member(true))),
        }}
      >
        <RouterProvider router={router} />
      </AuthContext.Provider>
    </QueryClientProvider>
  );
  const { rerender } = render(page(member(false)));

  await enterAgreement();
  await confirmPhoneNumber();

  await waitFor(() =>
    expect(pathname() + search()).toBe(walkthroughStartHref()),
  );
});

test("returns a paused member who joins again to their tasks, without the walkthrough", async () => {
  withContract();
  visit(agreementLink, {
    ...member(false),
    lastContractEvent: {
      type: "suspended",
      date: "2026-03-01T12:00:00.000Z",
      automatic: true,
      contractId: 1,
    },
  });

  await enterAgreement();
  await confirmPhoneNumber();

  await waitFor(() => expect(pathname()).toBe("/tasks"));
  expect(search()).toBe("");
});

const failToSign = async (expected: string) => {
  stub.contract = agreement;
  visit(`/onboarding?step=${OnboardingStep.Agreement}`, member(false));

  fireEvent.change(await screen.findByLabelText("Sign your full name"), {
    target: { value: "Sam Member" },
  });
  const join = screen.getByRole("button", { name: "Next" });
  fireEvent.click(join);
  expect(join.getAttribute("aria-disabled")).toBe("true");
  expect(join.hasAttribute("disabled")).toBe(false);

  expect(await screen.findByText(expected)).toBeTruthy();
  await waitFor(() =>
    expect(
      screen
        .getByRole("button", { name: "Next" })
        .getAttribute("aria-disabled"),
    ).toBeNull(),
  );
};

test.each([
  [400, "Contract is outdated"],
  [401, membershipAgreement.signSessionExpired],
  [500, "We couldn’t record your agreement. Please try again."],
])(
  "shows a signature refused with %i as %j and lets the member try again",
  async (status, expected) => {
    stub.signRefusal = { status, message: "Contract is outdated" };
    await failToSign(expected);
  },
);

test("lets the member try again when the agreement never reached the server", async () => {
  stub.signUnreachable = true;
  await failToSign("We couldn’t record your agreement. Please try again.");
});

test("offers the tab's invitation on login", async () => {
  sessionStorage.setItem(
    "alliance:invite",
    JSON.stringify({ explicit: null, saved: "good" }),
  );
  visit("/login");

  const accept = await screen.findByRole("link", { name: "Accept invite" });
  expect(accept.getAttribute("href")).toBe("/signup?ref=good");
});

test("offers no invitation on the signup it leads to", async () => {
  sessionStorage.setItem(
    "alliance:invite",
    JSON.stringify({ explicit: null, saved: "good" }),
  );
  visit("/signup?ref=good");

  await screen.findByRole("link", { name: /Log In/ });
  expect(screen.queryByRole("link", { name: "Accept invite" })).toBeNull();
});

test("resumes a signed-out visitor's draft without waiting for the session", () => {
  localStorage.setItem(
    "alliance:onboarding-draft",
    JSON.stringify({
      email: "member@example.com",
      password: "a long password",
      step: OnboardingStep.Scale,
      referralCode: null,
      savedAt: Date.now(),
    }),
  );
  visit("/onboarding", undefined, { authLoading: true });

  expect(step()).toBe(OnboardingStep.Scale);
});

test("resumes a draft saved on the removed minutes step at the agreement", () => {
  localStorage.setItem(
    "alliance:onboarding-draft",
    JSON.stringify({
      email: "member@example.com",
      password: "a long password",
      step: "minutes",
      referralCode: null,
      savedAt: Date.now(),
    }),
  );
  visit("/onboarding", undefined, { authLoading: true });

  expect(step()).toBe(OnboardingStep.Agreement);
});

test("sends a member on a link to the removed minutes step to the agreement", async () => {
  stub.contract = agreement;
  visit("/onboarding?step=minutes", member(false));

  expect(await screen.findByLabelText("Sign your full name")).toBeTruthy();
});

import { koraActionReviewPath } from "@alliance/common/kora";
import type { UserDto } from "@alliance/shared/client";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, jest, onTestFinished, spyOn } from "bun:test";
import { createMemoryRouter, RouterProvider, useLocation } from "react-router";
import AppLayout from "./applayout";
import {
  type ImpersonatedPage,
  ViewedSession,
} from "./components/impersonation/useImpersonation";
import { AuthContext } from "./lib/AuthContext";
import { deferPhoneStep, phoneStepHref } from "./onboarding/flow";
import { testAuthUser } from "./stories/testData";
import { authValue } from "./testing/authValue";

serveApi(
  routes({
    "POST /auth/impersonate/stop": () => Response.json({ restored: false }),
  }),
);

it("logs out once when the session is reported ended more than once", () => {
  const logout = jest.fn(() => Promise.resolve());
  const router = createMemoryRouter(
    [
      { path: "/tasks", Component: AppLayout },
      { path: "/login", Component: () => null },
    ],
    { initialEntries: ["/tasks"] },
  );
  render(
    <AuthContext.Provider value={authValue({ loading: true, logout })}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );

  act(() => {
    window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    window.dispatchEvent(new CustomEvent("auth:unauthorized"));
  });

  expect(logout).toHaveBeenCalledTimes(1);
});

const Where = () => {
  const location = useLocation();
  return (
    <div data-testid="where">{`${location.pathname}${location.search}`}</div>
  );
};

const openAs = (
  path: string,
  {
    user,
    isImpersonation = false,
    impersonatedPage = isImpersonation
      ? { member: user, session: ViewedSession.Open }
      : null,
    logout = () => Promise.resolve(),
  }: {
    user: UserDto;
    isImpersonation?: boolean;
    impersonatedPage?: ImpersonatedPage | null;
    logout?: () => Promise<void>;
  },
) => {
  const router = createMemoryRouter(
    [
      {
        Component: AppLayout,
        children: [
          { path: "/tasks", Component: Where },
          { path: "/deleteaccount", Component: Where },
          { path: "/actions/:id/review", Component: Where },
        ],
      },
      { path: "/onboarding", Component: Where },
    ],
    { initialEntries: [path] },
  );
  render(
    <AuthContext.Provider
      value={authValue({ user, isImpersonation, impersonatedPage, logout })}
    >
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );
  return screen.queryByTestId("where")?.textContent;
};

it.each([
  ["shows", true],
  ["doesn't show", false],
])(
  "%s the impersonation bar when isImpersonation is %p",
  (_, isImpersonation) => {
    openAs("/tasks", { user: testAuthUser, isImpersonation });
    expect(
      screen.queryAllByRole("region", { name: "Impersonation" }),
    ).toHaveLength(isImpersonation ? 1 : 0);
  },
);

/** A page loaded to impersonate another member than `user`, whose session it
 * now holds. */
const moved = (user: UserDto) => ({
  user,
  impersonatedPage: {
    member: { ...testAuthUser, id: user.id + 1 },
    session: ViewedSession.Moved,
  },
});

it.each([
  [
    "is the impersonated member's",
    { user: testAuthUser, isImpersonation: true },
    { assigns: 1, reloads: 0 },
  ],
  [
    "another tab put in its place",
    moved(testAuthUser),
    { assigns: 0, reloads: 1 },
  ],
])(
  "leaves it to the bar, without logging out, when the session that ended %s",
  async (_, as, { assigns, reloads }) => {
    const assign = spyOn(window.location, "assign").mockImplementation(
      () => {},
    );
    onTestFinished(() => assign.mockRestore());
    const reload = spyOn(window.location, "reload").mockImplementation(
      () => {},
    );
    onTestFinished(() => reload.mockRestore());
    const logout = jest.fn(() => Promise.resolve());
    openAs("/tasks", { ...as, logout });
    act(() => {
      window.dispatchEvent(new CustomEvent("auth:unauthorized"));
    });
    await waitFor(() => {
      expect(assign).toHaveBeenCalledTimes(assigns);
      expect(reload).toHaveBeenCalledTimes(reloads);
    });
    expect(logout).not.toHaveBeenCalled();
  },
);

const signed = {
  ...testAuthUser,
  hasActiveContract: true,
  phoneConfirmationOwed: true,
};

it("sends a signed member with no phone number to the phone step, then back", () => {
  expect(openAs("/tasks?x=1#done", { user: signed })).toBe(
    phoneStepHref("/tasks?x=1#done"),
  );
});

it.each([
  [
    "a member with a number",
    "/tasks",
    {
      user: {
        ...signed,
        phoneNumber: "+14155552671",
        phoneNumberVerified: true,
        phoneConfirmationOwed: false,
      },
    },
  ],
  [
    "a member who joined before signup confirmed numbers",
    "/tasks",
    { user: { ...signed, phoneConfirmationOwed: false } },
  ],
  ["a member who hasn't signed", "/tasks", { user: testAuthUser }],
  ["an admin impersonating", "/tasks", { user: signed, isImpersonation: true }],
  ["account deletion", "/deleteaccount", { user: signed }],
  ["the app's KORA review", koraActionReviewPath(7), { user: signed }],
])("lets %s through", (_who, path, as) => {
  expect(openAs(path, as)).toBe(path);
});

it("puts the way back to admin ahead of the page", () => {
  openAs("/tasks", { user: testAuthUser, isImpersonation: true });
  const back = screen.getByRole("button", { name: "Back to admin" });
  expect(
    back.compareDocumentPosition(screen.getByTestId("where")) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

it("keeps a member who owes a number out of a page another tab moved to them, offering a reload", () => {
  expect(openAs("/tasks", moved(signed))).toBeUndefined();
  expect(screen.getByRole("button", { name: "Reload" })).toBeTruthy();
});

afterEach(() => sessionStorage.clear());

it("lets a member who continued without a number through for the rest of the visit", () => {
  deferPhoneStep(signed.id);
  expect(openAs("/tasks", { user: signed })).toBe("/tasks");
});

it("still sends a member to the phone step after they open account deletion", async () => {
  const router = createMemoryRouter(
    [
      {
        Component: AppLayout,
        children: [
          { path: "/tasks", Component: Where },
          { path: "/deleteaccount", Component: Where },
        ],
      },
      { path: "/onboarding", Component: Where },
    ],
    { initialEntries: ["/deleteaccount"] },
  );
  render(
    <AuthContext.Provider value={authValue({ user: signed })}>
      <RouterProvider router={router} />
    </AuthContext.Provider>,
  );

  await act(() => router.navigate("/tasks"));

  expect(screen.getByTestId("where").textContent).toBe(phoneStepHref("/tasks"));
});

it("leaves a member on the page when they clear their number there", () => {
  const router = createMemoryRouter(
    [
      {
        Component: AppLayout,
        children: [{ path: "/settings", Component: Where }],
      },
      { path: "/onboarding", Component: Where },
    ],
    { initialEntries: ["/settings"] },
  );
  const page = (user: UserDto) => (
    <AuthContext.Provider value={authValue({ user })}>
      <RouterProvider router={router} />
    </AuthContext.Provider>
  );
  const { rerender } = render(
    page({
      ...signed,
      phoneNumber: "+14155552671",
      phoneNumberVerified: true,
      phoneConfirmationOwed: false,
    }),
  );

  rerender(page(signed));

  expect(screen.getByTestId("where").textContent).toBe("/settings");
});

it("still sends a member to the phone step when another account continued without one", () => {
  deferPhoneStep(signed.id + 1);
  expect(openAs("/tasks", { user: signed })).toBe(phoneStepHref("/tasks"));
});

import type { ContractDto, UserDto } from "@alliance/shared/client";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import * as configModule from "@alliance/sharedweb/lib/config";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { z } from "zod";
import * as ytEmbedModule from "../components/AllianceIntroYouTubeEmbed";
import { AuthContext } from "../lib/AuthContext";
import { InviteSessionProvider } from "../site/invite/InviteSession";
import { testAuthUser } from "../stories/testData";
import { authValue } from "../testing/authValue";
import OnboardingPage from "./OnboardingPage";

type ApiStub = {
  contract: ContractDto | null;
  signRefusal: { status: number; message: string } | null;
  signUnreachable: boolean;
  /** Holds the signature's answer until it settles. */
  signHeld: Promise<void> | null;
  /** Holds the registration's answer until it settles. */
  registerHeld: Promise<void> | null;
  /** The numbers a code was sent to. */
  codeSends: string[];
  sendUnreachable: boolean;
  sendRefusal: { status: number; error: string; message: string } | null;
  /** The codes the member entered. */
  codeVerifies: string[];
  verifyRefusal: { status: number; error: string; message: string } | null;
  signatures: number;
};

const freshStub = (): ApiStub => ({
  contract: null,
  signRefusal: null,
  signUnreachable: false,
  signHeld: null,
  registerHeld: null,
  codeSends: [],
  sendUnreachable: false,
  sendRefusal: null,
  codeVerifies: [],
  verifyRefusal: null,
  signatures: 0,
});

const refusal = (params: { status: number; error: string; message: string }) =>
  Response.json(
    { statusCode: params.status, error: params.error, message: params.message },
    { status: params.status },
  );

/** What the API answers and has received, reset before each test. */
export let stub = freshStub();

declare global {
  interface Window {
    happyDOM: { setURL: (url: string) => void };
  }
}

/** Call once per test file: serves the API and resets `stub` before each test. */
export function setUpOnboardingPage() {
  serveApi(
    routes({
      "GET /contract/current": () => Response.json(stub.contract),
      "POST /auth/register": async () => {
        await stub.registerHeld;
        return Response.json({});
      },
      "GET /auth/me": () => Response.json({ user: testAuthUser }),
      "POST /contract/sign/:id": async () => {
        stub.signatures += 1;
        await stub.signHeld;
        if (stub.signUnreachable) throw new TypeError("Failed to fetch");
        return stub.signRefusal === null
          ? Response.json({ date: "2026-03-10T12:00:00.000Z" })
          : Response.json(
              {
                statusCode: stub.signRefusal.status,
                message: stub.signRefusal.message,
              },
              { status: stub.signRefusal.status },
            );
      },
      "GET /user/referrerProfile/:code": () =>
        Response.json({
          kind: "user",
          displayName: "Inviter",
          profilePicture: null,
        }),
      "GET /user/onetimeInvite/:code": () =>
        new Response(null, { status: 404 }),
      "POST /user/nmembers": () => Response.json({ count: 1000 }),
      "GET /user/slug/:id": () =>
        Response.json({ profilePicture: null, displayName: "" }),
      "GET /user/signupSocialProof": () => Response.json({ profiles: [] }),
      "POST /user/phone/code": async ({ request }) => {
        if (stub.sendUnreachable) throw new TypeError("Failed to fetch");
        if (stub.sendRefusal) return refusal(stub.sendRefusal);
        const body = z
          .object({ phoneNumber: z.string() })
          .parse(await request.json());
        stub.codeSends.push(body.phoneNumber);
        return Response.json({
          challengeToken: `challenge-${stub.codeSends.length}`,
          maskedDestination: "•••• 2671",
          resendAvailableAt: new Date(Date.now() + 60_000).toISOString(),
          expiresAt: new Date(Date.now() + 600_000).toISOString(),
        });
      },
      "POST /user/phone/code/verify": async ({ request }) => {
        const body = z.object({ code: z.string() }).parse(await request.json());
        stub.codeVerifies.push(body.code);
        if (stub.verifyRefusal) return refusal(stub.verifyRefusal);
        return new Response(null, { status: 204 });
      },
    }),
  );

  beforeEach(() => {
    stub = freshStub();
    localStorage.clear();
    sessionStorage.clear();
    // The landing body's player reaches for a YouTube thumbnail on render.
    jest.spyOn(ytEmbedModule, "default").mockImplementation(() => <></>);
    // The OAuth return URL the account step builds needs a real origin.
    jest
      .spyOn(configModule, "getBaseUrl")
      .mockReturnValue("https://test.alliance");
  });

  // The OAuth return URL the account step builds needs a real origin.
  window.happyDOM.setURL("https://test.alliance/onboarding");
}

export const agreement: ContractDto = {
  id: 1,
  markdown: "",
  description: [{ point: "Act together", subtext: "" }],
};

/** The session the provider set by the time the page reads it. */
export const member = (hasActiveContract: boolean): UserDto => ({
  ...testAuthUser,
  hasActiveContract,
});

export const Search = () => (
  <>
    <div data-testid="search">{useLocation().search}</div>
    <div data-testid="pathname">{useLocation().pathname}</div>
  </>
);

export const search = () => screen.getByTestId("search").textContent ?? "";

export const pathname = () => screen.getByTestId("pathname").textContent ?? "";

export const step = () => new URLSearchParams(search()).get("step");

/**
 * Returns a call that settles auth on the user it is given, keeping the page
 * mounted.
 */
export const visit = (
  url: string,
  user?: UserDto,
  {
    authLoading = false,
    logout,
  }: { authLoading?: boolean; logout?: () => Promise<void> } = {},
) => {
  const queryClient = new QueryClient();
  const page = (pageUser: UserDto | undefined, loading: boolean) => (
    <MemoryRouter initialEntries={[url]}>
      <QueryClientProvider client={queryClient}>
        <AuthContext.Provider
          value={authValue({
            user: pageUser,
            loading,
            ...(logout && { logout }),
          })}
        >
          <InviteSessionProvider>
            <OnboardingPage />
            <Search />
          </InviteSessionProvider>
        </AuthContext.Provider>
      </QueryClientProvider>
    </MemoryRouter>
  );
  const { rerender } = render(page(user, authLoading));
  return (settled?: UserDto) => rerender(page(settled, false));
};

export const CODE = "123456";

/** Enters a number on the phone step and the code texted to it. */
export const confirmPhoneNumber = async (number = "4155552671") => {
  fireEvent.change(await screen.findByLabelText("Phone number"), {
    target: { value: number },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  fireEvent.change(await screen.findByLabelText("Code"), {
    target: { value: CODE },
  });
};

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, jest } from "bun:test";
import type { ReactNode } from "react";
import { makeUser } from "./testFixtures";
import { routes, serveApi } from "./testing/serveApi";
import { meQuery } from "./useMe";
import { useVerifyPhoneCode } from "./usePhoneCode";

serveApi(
  routes({
    "POST /user/phone/code/verify": () => new Response(null, { status: 204 }),
    "GET /auth/me": () => Response.json({ message: "down" }, { status: 500 }),
  }),
);

describe("useVerifyPhoneCode", () => {
  it("leaves the member owing nothing when the reload after a correct code fails", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    queryClient.setQueryData(meQuery.queryKey, {
      user: makeUser({ phoneNumber: null, phoneConfirmationOwed: true }),
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useVerifyPhoneCode(), { wrapper });

    await act(() =>
      result.current.mutateAsync({
        phoneNumber: "+14155552671",
        challengeToken: "token",
        code: "000000",
      }),
    );

    expect(queryClient.getQueryData(meQuery.queryKey)?.user).toEqual(
      expect.objectContaining({
        phoneNumber: "+14155552671",
        phoneNumberVerified: true,
        phoneConfirmationOwed: false,
      }),
    );
  });
});

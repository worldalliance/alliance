import { NodeEnv } from "@alliance/common/node-env";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { setWebRuntimeConfig } from "@alliance/sharedweb/lib/runtimeConfig";
import { deployedWebRuntimeConfig } from "@alliance/sharedweb/lib/testing/runtimeConfig";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, mock, spyOn } from "bun:test";
import { AuthProvider } from "../lib/AuthContext";
import LoginPage from "./LoginPage";

let status = 200;
const assign = mock((_: string | URL) => {});

const signedOut = () => Response.json({ message: "No" }, { status: 401 });

serveApi(
  routes({
    "GET /": () => new Response(null, { status: 200 }),
    "GET /auth/me": signedOut,
    "POST /auth/refresh": signedOut,
    "POST /auth/passwordless/admin": () =>
      status === 200
        ? new Response(null, { status })
        : Response.json({ message: "No" }, { status }),
  }),
);

beforeEach(() => {
  status = 200;
  assign.mockClear();
  spyOn(window.location, "assign").mockImplementation(assign);
});

afterEach(() => {
  cleanup();
  spyOn(window.location, "assign").mockRestore();
});

const show = async (passwordlessLogin: boolean) => {
  setWebRuntimeConfig({
    ...deployedWebRuntimeConfig(NodeEnv.Staging),
    passwordlessLogin,
  });
  render(
    <AuthProvider>
      <LoginPage />
    </AuthProvider>,
  );
  await screen.findByRole("button", { name: "Log in" });
};

it("asks for a password where the deployment needs one", async () => {
  await show(false);
  expect(
    screen.queryByRole("button", { name: "Continue as admin" }),
  ).toBeNull();
});

it("continues as admin without a password", async () => {
  await show(true);
  fireEvent.click(screen.getByRole("button", { name: "Continue as admin" }));
  await waitFor(() => expect(assign).toHaveBeenCalledWith("/"));
});

it("says when continuing as admin failed", async () => {
  status = 500;
  await show(true);
  fireEvent.click(screen.getByRole("button", { name: "Continue as admin" }));
  expect(await screen.findByText("Couldn't log in. Try again.")).toBeTruthy();
  expect(assign).not.toHaveBeenCalled();
  expect(
    screen.getByRole("button", { name: "Continue as admin" }),
  ).toBeTruthy();
});

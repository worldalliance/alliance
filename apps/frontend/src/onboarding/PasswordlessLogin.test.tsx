import { NodeEnv } from "@alliance/common/node-env";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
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
import { afterEach, beforeEach, expect, it, mock } from "bun:test";
import { MemoryRouter, useLocation } from "react-router";
import { AuthContext } from "../lib/AuthContext";
import { authValue } from "../testing/authValue";
import { AccountStep } from "./AccountStep";

declare const happyDOM: { setURL: (url: string) => void };

const fresh = () => ({ logins: new Array<string>(), status: 200 });
const server = fresh();
const onLogin = mock(async () => {});

const answer = (login: string) => {
  server.logins.push(login);
  return server.status === 200
    ? new Response(null, { status: 200 })
    : Response.json({ message: "No" }, { status: server.status });
};

serveApi(
  routes({
    "POST /auth/passwordless/admin": () => answer("admin"),
    "POST /auth/passwordless/members/search": () =>
      Response.json({ candidates: [{ id: 108, name: "Juniper Vale" }] }),
    "POST /auth/passwordless/members/:userId": ({ params }) =>
      answer(params.userId),
  }),
);

const Path = () => <span data-testid="path">{useLocation().pathname}</span>;
const path = () => screen.getByTestId("path").textContent;

const show = (params: {
  passwordlessLogin: boolean;
  startInLogin?: boolean;
}) => {
  setWebRuntimeConfig({
    ...deployedWebRuntimeConfig(NodeEnv.Staging),
    passwordlessLogin: params.passwordlessLogin,
  });
  const { wrapper } = queryWrapper();
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <AuthContext.Provider value={authValue({ onLogin })}>
        <Path />
        <AccountStep
          email=""
          onEmailChange={() => {}}
          password=""
          onPasswordChange={() => {}}
          onCreateAccount={() => {}}
          redirectAfterLogin="/tasks"
          startInLogin={params.startInLogin ?? true}
          referralCode={null}
          providerError={null}
        />
      </AuthContext.Provider>
    </MemoryRouter>,
    { wrapper },
  );
};

const button = (name: string | RegExp) => screen.getByRole("button", { name });

const pickJuniper = async () => {
  fireEvent.click(button("Log in as a member"));
  fireEvent.change(screen.getByLabelText("Find a member"), {
    target: { value: "jun" },
  });
  fireEvent.click(await screen.findByRole("button", { name: /Juniper Vale/ }));
};

beforeEach(() => {
  Object.assign(server, fresh());
  // The provider links the page builds need a real origin.
  happyDOM.setURL("https://thursday.alliance.test/login");
});

afterEach(() => {
  cleanup();
  onLogin.mockClear();
  happyDOM.setURL("http://localhost:3000/");
});

it("is offered only where the deployment allows it, and only for logging in", () => {
  show({ passwordlessLogin: false });
  expect(screen.queryByRole("button", { name: /as admin/ })).toBeNull();
  cleanup();
  show({ passwordlessLogin: true, startInLogin: false });
  expect(screen.queryByRole("button", { name: /as admin/ })).toBeNull();
});

it("logs in as admin, beside the password form", async () => {
  show({ passwordlessLogin: true });
  expect(screen.getByLabelText("Password")).toBeTruthy();
  fireEvent.click(button("Continue as admin"));
  fireEvent.click(button("Logging in…"));
  await waitFor(() => expect(path()).toBe("/tasks"));
  expect(server.logins).toEqual(["admin"]);
  expect(onLogin).toHaveBeenCalledTimes(1);
});

it("logs in as a member found by name", async () => {
  show({ passwordlessLogin: true });
  await pickJuniper();
  await waitFor(() => expect(path()).toBe("/tasks"));
  expect(server.logins).toEqual(["108"]);
  expect(onLogin).toHaveBeenCalledTimes(1);
});

it("says a login failed, and can be tried again", async () => {
  server.status = 500;
  show({ passwordlessLogin: true });
  fireEvent.click(button("Continue as admin"));
  expect((await screen.findByRole("alert")).textContent).toBe(
    "Couldn't log in. Try again.",
  );
  await pickJuniper();
  await screen.findByText("Couldn't log in. Choose the member again.");
  expect(screen.getAllByRole("alert")).toHaveLength(1);
  expect(path()).toBe("/login");

  server.status = 200;
  fireEvent.click(button("Continue as admin"));
  await waitFor(() => expect(path()).toBe("/tasks"));
});

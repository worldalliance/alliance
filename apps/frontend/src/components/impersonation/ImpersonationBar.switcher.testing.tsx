import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach } from "bun:test";
import { Page, stubLocation, viewing } from "./ImpersonationBar.testing";

export const other = { id: 121, name: "Admin Ana Ortiz" };

export const refused = (status: number) =>
  Response.json({ message: "No" }, { status });

const fresh = () => ({
  session: { userId: viewing.id, isImpersonation: true },
  stops: 0,
  searched: new Array<string>(),
  searchStatus: 200,
  searchGate: Promise.resolve(),
  found: [other],
  switchedTo: new Array<string>(),
  switchGate: Promise.resolve(),
  switchStatus: 200,
});

/** Call at file scope: it registers the file's hooks. */
export function serveSwitcher() {
  const server = { ...fresh(), ...stubLocation() };

  const changedSince = async (request: Request): Promise<boolean> => {
    const { viewedId } = await request.json();
    const { isImpersonation, userId } = server.session;
    return !isImpersonation || userId !== viewedId;
  };

  const api = serveApi(
    routes({
      "GET /auth/session": () => Response.json(server.session),
      "POST /auth/impersonate/stop": async ({ request }) => {
        server.stops += 1;
        if (await changedSince(request)) return refused(409);
        return Response.json({ restored: true });
      },
      "POST /auth/impersonate/members/search": async ({ request }) => {
        const { query } = await request.json();
        server.searched.push(query);
        await server.searchGate;
        if (server.searchStatus !== 200) return refused(server.searchStatus);
        return Response.json({
          candidates: query === "nobody" ? [] : server.found,
        });
      },
      "POST /auth/impersonate/switch/:userId": async ({ params, request }) => {
        server.switchedTo.push(params.userId);
        await server.switchGate;
        if (server.switchStatus !== 200) return refused(server.switchStatus);
        if (await changedSince(request)) return refused(409);
        return new Response(null, { status: 200 });
      },
    }),
  );

  beforeEach(() => void Object.assign(server, fresh()));

  return { api, server };
}

// Retries as the app's client does, so the search has to opt out.
export const show = () => {
  const { client: queryClient, wrapper } = queryWrapper({ retry: 3 });
  render(<Page />, { wrapper });
  return queryClient;
};

export const search = (query: string) =>
  fireEvent.change(screen.getByLabelText("Find a member"), {
    target: { value: query },
  });

export const openSwitcher = () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Switch" }));
};

export const findAna = async () => {
  openSwitcher();
  search("ana");
  return screen.findByRole("button", { name: /Admin Ana Ortiz/ });
};

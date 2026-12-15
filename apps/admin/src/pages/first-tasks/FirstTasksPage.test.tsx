import { makeAction } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { createMemoryRouter, RouterProvider } from "react-router";
import { LeaveGuardContext } from "../../lib/useLeaveGuard";
import { ToastProvider } from "../../ui/ToastProvider";
import FirstTasksPage from "./FirstTasksPage";

const alwaysOn = (id: number, name: string) =>
  makeAction({ id, name, availability: "always_on" });

const stored = {
  firstAction: null,
  secondAction: null,
  firstConfiguredAt: null,
};
let saves: unknown[] = [];
serveApi(
  routes({
    "GET /actions/all": () =>
      Response.json([
        alwaysOn(1, "Call a council member"),
        alwaysOn(2, "Ask a cafe"),
        makeAction({ id: 3, name: "Weekly letter" }),
      ]),
    "GET /new-member-sequence": () => Response.json(stored),
    "PUT /new-member-sequence": async ({ request }) => {
      const body = await request.json();
      saves.push(body);
      return Response.json({
        firstAction: { id: 1, name: "Call a council member" },
        secondAction: { id: 2, name: "Ask a cafe" },
        firstConfiguredAt: "2026-03-01T17:00:00Z",
      });
    },
  }),
);

afterEach(() => {
  cleanup();
  saves = [];
});

const renderPage = () => {
  const router = createMemoryRouter(
    [
      {
        path: "/tasks/first-tasks",
        element: (
          <LeaveGuardContext.Provider value={new Set()}>
            <FirstTasksPage />
          </LeaveGuardContext.Provider>
        ),
      },
    ],
    { initialEntries: ["/tasks/first-tasks"] },
  );
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    queryWrapper(),
  );
};

describe("FirstTasksPage", () => {
  it("offers only always-on tasks and saves both picks", async () => {
    renderPage();
    const first = await screen.findByLabelText("First task", { exact: true });
    await waitFor(() =>
      expect(first.textContent).toContain("Call a council member"),
    );
    expect(first.textContent).not.toContain("Weekly letter");

    fireEvent.change(first, { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Second task", { exact: true }), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(saves).toEqual([{ firstActionId: 1, secondActionId: 2 }]),
    );
    expect(
      await screen.findByText(/first signed their agreement on or after /),
    ).toBeTruthy();
  });
});

import type {
  ContractEventDto,
  StaffDirectoryEntryDto,
  UserDto,
} from "@alliance/shared/client";
import { makeUser } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, jest } from "bun:test";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router";
import LeaveGuard from "../../components/LeaveGuard";
import { answerLeaveGuard } from "../../lib/testing/leaveGuard";
import { ToastProvider } from "../../ui/ToastProvider";
import PeoplePage from "./PeoplePage";

const signed: ContractEventDto = {
  type: "signed",
  date: "2026-01-01T00:00:00.000Z",
  automatic: false,
  contractId: null,
};
const people = [
  makeUser({ id: 1, name: "Ada", email: "ada@example.com" }),
  makeUser({ id: 2, name: "Grace", email: "grace@example.com" }),
  makeUser({ id: 3, name: "Lin", email: "lin@example.com" }),
];
const users: UserDto[] = people.map((user) => ({
  ...user,
  lastContractEvent: signed,
}));
const staff = people.map(
  (user, index) =>
    ({
      id: user.id,
      displayName: user.name,
      profilePicture: null,
      staffTitle: null,
      staffLink: null,
      staffDisplayOrder: index,
    }) satisfies StaffDirectoryEntryDto,
);

serveApi(
  routes({
    "GET /user/list": () => Response.json(users),
    "GET /analytics/time-spent-per-user-total": () => Response.json([]),
    "GET /user/tags": () => Response.json([]),
    "GET /actions/action-relations": () =>
      Response.json({ actions: [], suites: [], users: [] }),
    "GET /community/memberContactInfo": () => Response.json([]),
    "GET /user/staff-directory-admin": () => Response.json(staff),
    "GET /user/admin/awayranges": () =>
      Response.json(
        [3, 1].map((userId) => ({
          id: userId,
          userId,
          userName: people.find((user) => user.id === userId)?.name,
          startDate: "2030-03-05T08:00:00.000Z",
          endDate: "2030-03-12T07:00:00.000Z",
          reason: "vacation",
          note: null,
          createdAt: "2030-01-01T00:00:00.000Z",
        })),
      ),
  }),
);

afterEach(() => jest.restoreAllMocks());

const renderPage = (url: string) => {
  const router = createMemoryRouter(
    [
      {
        element: (
          <LeaveGuard>
            <Outlet />
          </LeaveGuard>
        ),
        children: [
          { path: "/members", element: <PeoplePage /> },
          { path: "/members/:userId", element: null },
        ],
      },
    ],
    { initialEntries: [url] },
  );
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    queryWrapper(),
  );
  return router;
};

const AWAY_WINDOW = "from=2030-03-01T08:00:00.000Z&to=2030-03-31T07:00:00.000Z";

it.each([
  ["All", "/members"],
  ["Staff", "/members?tab=staff"],
  ["Away", `/members?tab=away&${AWAY_WINDOW}`],
])("opens the member's record from their name on %s", async (_tab, url) => {
  const router = renderPage(url);

  fireEvent.click(await screen.findByRole("link", { name: "Ada" }));

  expect(router.state.location.pathname).toBe("/members/1");
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("asks before a name drops unsaved Staff edits", async () => {
  const asked = answerLeaveGuard(false);
  const router = renderPage("/members?tab=staff");
  const [title] = await screen.findAllByPlaceholderText("Brief title");
  fireEvent.change(title, { target: { value: "Founder" } });

  fireEvent.click(screen.getByRole("link", { name: "Ada" }));

  expect(asked).toHaveBeenCalledTimes(1);
  expect(router.state.location.pathname).toBe("/members");
});

it("still asks before a tab switch drops unsaved Staff edits", async () => {
  const asked = answerLeaveGuard(false);
  const router = renderPage("/members?tab=staff");
  const [title] = await screen.findAllByPlaceholderText("Brief title");
  fireEvent.change(title, { target: { value: "Founder" } });

  await act(() => router.navigate("/members?tab=away"));

  expect(asked).toHaveBeenCalledTimes(1);
  expect(router.state.location.search).toBe("?tab=staff");
});

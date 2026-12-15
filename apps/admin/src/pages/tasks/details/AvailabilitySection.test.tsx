import { makeAction, makeEvent } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import type { ParsedActionDto } from "@alliance/shared/parsed-dtos";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import { createMemoryRouter, RouterProvider } from "react-router";
import { ToastProvider } from "../../../ui/ToastProvider";
import { LAUNCH_CONFIRM_TEXT } from "../events/eventRules";
import { AvailabilitySection } from "./AvailabilitySection";
import { eventsAfterLaunch } from "./availabilityRules";

const task = (overrides: Partial<ParsedActionDto> = {}): ParsedActionDto => ({
  ...makeAction({
    id: 7,
    name: "Ask a cafe",
    events: [
      makeEvent({
        id: 1,
        newStatus: "member_action",
        date: "2026-01-01T00:00:00Z",
        title: "Launch",
      }),
      makeEvent({
        id: 2,
        newStatus: "resolution",
        date: "2026-01-08T00:00:00Z",
        title: "Deadline",
      }),
    ],
  }),
  slug: "seven",
  followUpForms: [],
  staffPreview: false,
  prerequisiteActionIds: [],
  memberActionStart: null,
  memberActionDeadline: null,
  storedImage: null,
  storedSquareThumbnailImage: null,
  cohortExpression: { type: "AllMembers" },
  ...overrides,
});

let bodies: unknown[] = [];
let refuse = false;
serveApi(
  routes({
    "PUT /actions/:id/availability": async ({ request }) => {
      bodies.push(await request.json());
      return refuse
        ? Response.json({ message: "Give it an event" }, { status: 400 })
        : Response.json({});
    },
    "POST /actions/:id/relaunch": () => {
      bodies.push("relaunch");
      return Response.json({});
    },
  }),
);

afterEach(() => {
  cleanup();
  bodies = [];
  refuse = false;
});

const renderSection = (shown: ParsedActionDto) => {
  const errors: (string | null)[] = [];
  const router = createMemoryRouter(
    [
      {
        path: "/tasks/:id",
        element: (
          <AvailabilitySection task={shown} setError={(e) => errors.push(e)} />
        ),
      },
    ],
    { initialEntries: ["/tasks/7"] },
  );
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
    queryWrapper(),
  );
  return errors;
};

const typePhraseAndConfirm = (label: string) => {
  fireEvent.change(screen.getByPlaceholderText(LAUNCH_CONFIRM_TEXT), {
    target: { value: LAUNCH_CONFIRM_TEXT },
  });
  fireEvent.click(screen.getAllByRole("button", { name: label }).at(-1)!);
};

describe("eventsAfterLaunch", () => {
  it("lists the events after the Members taking action event", () => {
    expect(eventsAfterLaunch(task().events).map((e) => e.title)).toEqual([
      "Deadline",
    ]);
  });

  it("lists none before launch is scheduled", () => {
    expect(eventsAfterLaunch([])).toEqual([]);
  });
});

describe("AvailabilitySection", () => {
  it("names the events it removes and sends always-on once the phrase is typed", async () => {
    renderSection(task());
    fireEvent.click(screen.getByRole("button", { name: "Make always-on" }));
    expect(
      await screen.findByText(/the event after its launch \(Deadline\)/),
    ).toBeTruthy();
    typePhraseAndConfirm("Make always-on");
    await waitFor(() =>
      expect(bodies).toEqual([{ availability: "always_on" }]),
    );
  });

  it("shows the server's refusal as the page's error", async () => {
    refuse = true;
    const errors = renderSection(task());
    fireEvent.click(screen.getByRole("button", { name: "Make always-on" }));
    typePhraseAndConfirm("Make always-on");
    await waitFor(() => expect(errors.at(-1)).toBe("Give it an event"));
  });

  it("relaunches an always-on task and lists past relaunches", async () => {
    renderSection(
      task({
        availability: "always_on",
        relaunchedAt: ["2026-02-01T20:00:00Z"],
      }),
    );
    expect(screen.getByText(/^Relaunched /)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Relaunch" }));
    typePhraseAndConfirm("Relaunch");
    await waitFor(() => expect(bodies).toEqual(["relaunch"]));
  });

  it("makes an always-on task weekly after a plain confirmation", async () => {
    renderSection(task({ availability: "always_on" }));
    fireEvent.click(screen.getByRole("button", { name: "Make weekly" }));
    fireEvent.click(
      (await screen.findAllByRole("button", { name: "Make weekly" })).at(-1)!,
    );
    await waitFor(() => expect(bodies).toEqual([{ availability: "weekly" }]));
  });
});

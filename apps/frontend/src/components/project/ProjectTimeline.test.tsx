import type {
  ActionUpdateDto,
  ProjectPageContentDto,
} from "@alliance/shared/client";
import { makeAction, makeEvent } from "@alliance/shared/lib/testFixtures";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import ProjectTimeline from "./ProjectTimeline";

serveApi(
  routes({
    "POST /notifs/read-content": () => Response.json({ success: true }),
  }),
);

const daysAgo = (days: number) =>
  new Date(Date.now() - days * 86_400_000).toISOString();

const update = (
  overrides: Pick<ActionUpdateDto, "id" | "title" | "associatedEventId">,
): ActionUpdateDto => ({
  date: daysAgo(15),
  actionId: 10,
  visibleAt: null,
  notifyType: "none",
  notifiedAt: null,
  shortNotifString: "",
  schemaSnapshotId: 1,
  schema: {},
  cardImage: null,
  ...overrides,
});

const earlier = makeAction({
  id: 10,
  name: "Find a company",
  availability: "always_on",
  relaunchedAt: [daysAgo(2)],
  events: [makeEvent({ id: 1, date: daysAgo(20) })],
  updates: [
    update({ id: 1, title: "Launch news", associatedEventId: 1 }),
    update({ id: 2, title: "Loose news", associatedEventId: null }),
  ],
});
const openVariant = makeAction({
  id: 21,
  name: "Optionally invite a company",
  events: [
    makeEvent({ id: 2, date: daysAgo(10) }),
    makeEvent({
      id: 3,
      title: "Staff taking action",
      newStatus: "office_action",
      date: daysAgo(5),
    }),
  ],
});

const content: ProjectPageContentDto = {
  header: { id: 1, name: "Food waste", summary: "", image: null },
  tasks: [
    {
      id: 1,
      name: "Find a company",
      actionIds: [10],
      action: earlier,
      membersJoined: 40,
      membersCompleted: 30,
    },
    {
      id: 2,
      name: "Invite a company",
      actionIds: [20, 21],
      action: openVariant,
      membersJoined: 0,
      membersCompleted: 0,
    },
  ],
  generalUpdates: [
    {
      id: 7,
      name: "Project news",
      startDate: daysAgo(1),
      endDate: null,
      priority: 0,
      schema: {},
    },
  ],
};

const renderTimeline = () =>
  render(
    <QueryClientProvider client={queryWrapper().client}>
      <MemoryRouter>
        <ProjectTimeline
          content={content}
          openActionId={openVariant.id}
          openTask={<p>Open task contents</p>}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe("ProjectTimeline", () => {
  it("links each other task to the variant it shows, with one count across variants", () => {
    renderTimeline();
    expect(
      screen
        .getAllByRole("link", { name: "Find a company" })
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/actions/10", "/actions/10", "/actions/10"]);
    expect(screen.getByText("30 / 40 members completed")).toBeTruthy();
    expect(screen.getByText("Always on")).toBeTruthy();
  });

  it("expands the open task under its title, and shows no count before any member joins", () => {
    renderTimeline();
    expect(
      screen.getByRole("heading", { level: 2, name: "Invite a company" }),
    ).toBeTruthy();
    expect(screen.getByText("Open task contents")).toBeTruthy();
    expect(screen.queryByText(/0 \/ 0/)).toBeNull();
  });

  it("names the task a later event, relaunch or update belongs to", () => {
    renderTimeline();
    expect(screen.getByText("Staff taking action")).toBeTruthy();
    expect(screen.getByText("Relaunched")).toBeTruthy();
    expect(screen.getByText("Launch news")).toBeTruthy();
    expect(screen.getByText("Loose news")).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Invite a company" })
        .getAttribute("href"),
    ).toBe("/actions/21");
  });

  it("shows started general updates", () => {
    renderTimeline();
    expect(screen.getByText("General update")).toBeTruthy();
    expect(screen.getByText("Project news")).toBeTruthy();
  });
});

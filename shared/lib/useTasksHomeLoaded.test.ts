import { act, renderHook, waitFor } from "@testing-library/react";
import { makeAction, makeViewer } from "./testFixtures";
import { queryWrapper } from "./testing/queryWrapper";
import { routes, serveApi } from "./testing/serveApi";
import { useTasksHomeLoaded } from "./useTasksHomeLoaded";

enum Part {
  Tasks = "tasks",
  GeneralUpdates = "general updates",
  Updates = "recent updates",
  Feed = "feed",
  FollowUp = "follow-up form",
}

let held: { part: Part; status: number; release: Promise<void> };
const answer = async (part: Part, body: unknown) => {
  if (held.part !== part) return Response.json(body);
  await held.release;
  return Response.json(body, { status: held.status });
};

const FOLLOW_UP = makeAction({
  id: 11,
  viewer: makeViewer({ relation: "completed" }),
  followUpForms: [
    {
      id: 31,
      name: "Follow-up",
      startDate: "2020-01-01T00:00:00.000Z",
      endDate: null,
      instructions: null,
      actionId: 11,
      formId: 131,
    },
  ],
});

serveApi(
  routes({
    "GET /actions/loggedIn": () => answer(Part.Tasks, [FOLLOW_UP]),
    "GET /actions/generalUpdates/unread": () => answer(Part.GeneralUpdates, []),
    "GET /actions/updates": () => answer(Part.Updates, []),
    "GET /actions/homeFeed": () => answer(Part.Feed, []),
    "GET /tasks/slug/:id": () =>
      answer(Part.FollowUp, {
        id: 131,
        title: "Follow-up",
        formSnapshotId: 1,
        schema: { pages: [], outputViews: [] },
      }),
  }),
);

const parts = Object.values(Part);
it.each([
  ...parts.map((part) => ({ part, status: 200, ends: "loads" })),
  ...parts.map((part) => ({ part, status: 500, ends: "fails" })),
])("waits until the $part $ends", async ({ part, status }) => {
  let release = () => {};
  held = {
    part,
    status,
    release: new Promise((resolve) => {
      release = resolve;
    }),
  };
  const { result } = renderHook(() => useTasksHomeLoaded(), queryWrapper());
  await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  expect(result.current).toBe(false);

  release();
  await waitFor(() => expect(result.current).toBe(true));
});

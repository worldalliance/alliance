import { act, renderHook, waitFor } from "@testing-library/react";
import { makeActivity } from "./testFixtures";
import { queryWrapper } from "./testing/queryWrapper";
import { routes, serveApi } from "./testing/serveApi";
import useHomeFeed, { useResetHomeFeed } from "./useHomeFeed";

const page = (id: number) => [
  {
    type: "activity",
    date: `2026-01-0${id}T00:00:00.000Z`,
    activity: makeActivity({ id }),
  },
];

let reply: () => Promise<Response>;
let requests: number;

serveApi(
  routes({
    "GET /actions/homeFeed": () => {
      requests += 1;
      return reply();
    },
  }),
);

it("keeps the feed drawn while a reset refetches its first page alone", async () => {
  requests = 0;
  reply = async () => Response.json(page(3));
  const { result } = renderHook(
    () => ({ feed: useHomeFeed({ limit: 1 }), reset: useResetHomeFeed() }),
    queryWrapper(),
  );
  await waitFor(() => expect(result.current.feed.items).toHaveLength(1));
  reply = async () => Response.json(page(2));
  await act(async () => void (await result.current.feed.fetchNextPage()));
  await waitFor(() => expect(result.current.feed.items).toHaveLength(2));

  const held = Promise.withResolvers<Response>();
  reply = () => held.promise;
  act(() => result.current.reset());
  await waitFor(() => expect(requests).toBe(3));
  expect(result.current.feed.loading).toBe(false);
  expect(result.current.feed.items).toHaveLength(1);

  held.resolve(Response.json(page(4)));
  await waitFor(() =>
    expect(result.current.feed.items[0]?.date).toContain("2026-01-04"),
  );
  expect(requests).toBe(3);
});

it("pulls the next page after a refetch already running, from the page it loads", async () => {
  requests = 0;
  reply = async () => Response.json(page(3));
  const { result } = renderHook(
    () => ({ feed: useHomeFeed({ limit: 1 }), reset: useResetHomeFeed() }),
    queryWrapper(),
  );
  await waitFor(() => expect(result.current.feed.items).toHaveLength(1));

  const held = Promise.withResolvers<Response>();
  reply = () => held.promise;
  act(() => result.current.reset());
  await waitFor(() => expect(requests).toBe(2));
  act(() => void result.current.feed.fetchNextPage());
  reply = async () => Response.json(page(2));
  held.resolve(Response.json(page(4)));
  await waitFor(() =>
    expect(result.current.feed.items.map(({ date }) => date)).toEqual([
      "2026-01-04T00:00:00.000Z",
      "2026-01-02T00:00:00.000Z",
    ]),
  );
});

it("drops a first load still running at a reset, which may predate the completion", async () => {
  requests = 0;
  const held = Promise.withResolvers<Response>();
  reply = () => held.promise;
  const { result } = renderHook(
    () => ({ feed: useHomeFeed({ limit: 1 }), reset: useResetHomeFeed() }),
    queryWrapper(),
  );
  await waitFor(() => expect(requests).toBe(1));
  reply = async () => Response.json(page(4));
  act(() => result.current.reset());
  await waitFor(() => expect(requests).toBe(2));
  await act(async () => held.resolve(Response.json(page(3))));
  expect(result.current.feed.items.map(({ date }) => date)).toEqual([
    "2026-01-04T00:00:00.000Z",
  ]);
});

import { queryKeys } from "@alliance/shared/lib/queryKeys";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { VideoConversionNotices } from "./VideoConversionNotices";

const conversion = (id: number, changes: Record<string, unknown> = {}) => ({
  id,
  videoId: null,
  videoKey: null,
  status: "processing",
  originalFilename: `clip${id}.mp4`,
  failureReason: null,
  dateCreated: new Date().toISOString(),
  ...changes,
});

let conversions: ReturnType<typeof conversion>[] = [];
let listStatus = 200;
beforeEach(() => {
  listStatus = 200;
});
serveApi(
  routes({
    "GET /video-conversions": () =>
      Response.json({ available: true, conversions }, { status: listStatus }),
    "DELETE /video-conversions/:id": ({ params }) => {
      conversions = conversions.filter(({ id }) => id !== Number(params.id));
      return new Response(null, { status: 200 });
    },
  }),
);

const fallback = { current: { focus: jest.fn() } };
const show = (props: { videoId?: number } = {}, query = queryWrapper()) =>
  render(<VideoConversionNotices focusFallback={fallback} {...props} />, query);

it("shows a failure with its reason until it is dismissed", async () => {
  conversions = [
    conversion(1, { status: "failed", failureReason: "It's damaged." }),
  ];
  show();
  expect(await screen.findByText(/It's damaged\./)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Dismiss: clip1.mp4" }));
  await waitFor(() => expect(screen.queryByText(/It's damaged\./)).toBeNull());
});

it("shows only one video's conversions on its page", async () => {
  conversions = [conversion(1), conversion(2, { videoId: 9 })];
  show({ videoId: 9 });
  expect(await screen.findByText(/clip2\.mp4/)).toBeTruthy();
  expect(screen.queryByText(/clip1\.mp4/)).toBeNull();
});

it("refreshes the library once a conversion ends", async () => {
  conversions = [conversion(1)];
  const query = queryWrapper();
  query.client.setQueryData(queryKeys.videosAdmin(), []);
  show({}, query);
  await screen.findByText(/clip1\.mp4/);
  const stale = () =>
    query.client.getQueryState(queryKeys.videosAdmin())?.isInvalidated;
  expect(stale()).toBe(false);

  conversions = [];
  await act(() =>
    query.client.refetchQueries({
      queryKey: queryKeys.videoConversionsAdmin(),
    }),
  );
  await waitFor(() => expect(stale()).toBe(true));
});

it("moves focus to the next failure, then off the list", async () => {
  conversions = [
    conversion(1, { status: "failed" }),
    conversion(2, { status: "failed" }),
  ];
  show();
  fireEvent.click(
    await screen.findByRole("button", { name: "Dismiss: clip1.mp4" }),
  );
  await waitFor(() =>
    expect(document.activeElement?.getAttribute("aria-label")).toBe(
      "Try again: clip2.mp4",
    ),
  );
  fireEvent.click(screen.getByRole("button", { name: "Dismiss: clip2.mp4" }));
  await waitFor(() => expect(fallback.current.focus).toHaveBeenCalled());
});

it("says when conversions couldn't load, and loads them again", async () => {
  conversions = [conversion(1)];
  listStatus = 500;
  show();
  expect(await screen.findByText(/Couldn't load conversions/)).toBeTruthy();
  listStatus = 200;
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText(/clip1\.mp4/)).toBeTruthy();
});

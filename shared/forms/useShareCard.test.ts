import { DEFAULT_SHARE_CARD_BACKGROUNDS } from "@alliance/common/forms/share-card";
import { act, renderHook, waitFor } from "@testing-library/react";
import { queryWrapper } from "../lib/testing/queryWrapper";
import { routes, serveApi } from "../lib/testing/serveApi";
import {
  PreviewStatus,
  usePrepareShareCard,
  useShareCard,
} from "./useShareCard";

const card = {
  headline: "I did it",
  callToAction: "Join me",
  backgrounds: DEFAULT_SHARE_CARD_BACKGROUNDS,
};
const SHARED = {
  url: "https://example.test/share/abc",
  imageUrl: "https://example.test/api/shareCards/abc/image.png",
  backgroundId: "solar",
};

let previewFails: boolean;
let previewed: string[];
let sharedWith: unknown[];
let prepared: unknown[];

serveApi(
  routes({
    "GET /shareCards/preview": ({ request }) => {
      const id = new URL(request.url).searchParams.get("backgroundId") ?? "";
      previewed.push(id);
      if (previewFails) return new Response(null, { status: 500 });
      return Response.json({ image: `data:image/png;base64,${id}` });
    },
    "POST /shareCards/prepare": async ({ request }) => {
      prepared.push(await request.json());
      return new Response(null, { status: 500 });
    },
    "POST /shareCards": async ({ request }) => {
      const body = await request.json();
      sharedWith.push(body);
      return Response.json({ ...SHARED, backgroundId: body.backgroundId });
    },
  }),
);

beforeEach(() => {
  previewFails = false;
  previewed = [];
  sharedWith = [];
  prepared = [];
});

it("has the card prepared once, while the member fills in a form that has one", async () => {
  const { rerender } = renderHook(usePrepareShareCard, {
    initialProps: { shareCard: { formId: 7 }, filling: false },
  });
  expect(prepared).toEqual([]);
  rerender({ shareCard: { formId: 7 }, filling: true });
  rerender({ shareCard: { formId: 7 }, filling: true });
  await waitFor(() => expect(prepared).toEqual([{ formId: 7 }]));
});

it("previews and shares the first background only", async () => {
  const { result } = renderHook(
    () => useShareCard({ formId: 7, card }),
    queryWrapper(),
  );
  await waitFor(() =>
    expect(result.current.preview.status).toBe(PreviewStatus.Ready),
  );
  expect(previewed).toEqual(["grass"]);

  const shared = await act(() => result.current.share());
  expect(sharedWith).toEqual([{ formId: 7, backgroundId: "grass" }]);
  expect(shared.backgroundId).toBe("grass");
});

it("fails a preview that doesn't load, and retries it", async () => {
  previewFails = true;
  const { result } = renderHook(
    () => useShareCard({ formId: 7, card }),
    queryWrapper(),
  );
  await waitFor(() =>
    expect(result.current.preview.status).toBe(PreviewStatus.Failed),
  );
  previewFails = false;
  const failed = result.current.preview;
  if (failed.status !== PreviewStatus.Failed) throw new Error(failed.status);
  act(() => failed.retry());
  await waitFor(() =>
    expect(result.current.preview.status).toBe(PreviewStatus.Ready),
  );
});

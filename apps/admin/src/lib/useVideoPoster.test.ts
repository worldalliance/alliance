import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import * as capture from "@alliance/sharedweb/lib/captureVideoFrame";
import { renderHook, waitFor } from "@testing-library/react";
import { useVideoPoster } from "./useVideoPoster";

let posterStatus = 200;
const uploaded: string[] = [];
serveApi(
  routes({
    "GET /videos/:id/poster.jpg": () =>
      new Response(null, { status: posterStatus }),
    "POST /videos/:id/poster": async ({ params, request }) => {
      const file = (await request.formData()).get("file");
      uploaded.push(`${params.id}:${file instanceof File ? file.type : file}`);
      return new Response(null, { status: 201 });
    },
  }),
);

const captured = jest.spyOn(capture, "captureVideoFrame");
beforeEach(() => {
  uploaded.length = 0;
  captured.mockReset();
  captured.mockResolvedValue(new Blob(["x"], { type: "image/jpeg" }));
});
afterAll(() => captured.mockRestore());

const run = () => renderHook(() => useVideoPoster(7), queryWrapper()).result;

it("captures and stores a still for a video that has none", async () => {
  posterStatus = 404;
  const result = run();
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(captured.mock.calls[0][0]).toMatch(/\/videos\/7\/playlist\.m3u8$/);
  expect(uploaded).toEqual(["7:image/jpeg"]);
});

it("leaves a video that already has one alone", async () => {
  posterStatus = 200;
  const result = run();
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(captured).not.toHaveBeenCalled();
  expect(uploaded).toEqual([]);
});

it("fails without uploading when the frame can't be captured", async () => {
  posterStatus = 404;
  captured.mockRejectedValue(new Error("no frame"));
  const result = run();
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(uploaded).toEqual([]);
});

it("doesn't replace a poster it couldn't check for", async () => {
  posterStatus = 503;
  const result = run();
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(captured).not.toHaveBeenCalled();
});

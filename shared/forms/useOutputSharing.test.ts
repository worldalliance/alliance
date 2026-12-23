import type { FormSchema } from "@alliance/common/forms/form-schema";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { FormResponseDto } from "../client";
import { makeFormResponse } from "../lib/testFixtures";
import { queryWrapper } from "../lib/testing/queryWrapper";
import { routes, serveApi } from "../lib/testing/serveApi";
import { useOutputSharing } from "./useOutputSharing";

const schema: FormSchema = {
  pages: [
    {
      id: "p1",
      fields: [
        {
          id: "favorite",
          type: "input",
          kind: "textarea",
          label: "Favorite",
          output: { output: true },
        },
      ],
    },
  ],
  outputViews: [],
  askSharingOnCompletion: true,
};

const response = makeFormResponse({ id: 7, publicAnswers: { favorite: true } });

let answer: (sharePublicly: boolean) => Response;
const sent: unknown[] = [];

serveApi(
  routes({
    "PATCH /tasks/myResponse/:responseId/sharing": async ({
      request,
      params,
    }) => {
      const body = await request.json();
      sent.push([params.responseId, body]);
      return answer(body.sharePublicly);
    },
  }),
);

beforeEach(() => {
  sent.length = 0;
  answer = (favorite) =>
    Response.json({ ...response, publicAnswers: { favorite } });
});

const render = (params: {
  schema: FormSchema;
  response: FormResponseDto | null;
}) => renderHook(() => useOutputSharing(params), queryWrapper());

describe("useOutputSharing", () => {
  it("asks nothing for a form that doesn't ask on completion", () => {
    const { result } = render({
      schema: { ...schema, askSharingOnCompletion: undefined },
      response,
    });
    expect(result.current).toBeNull();
  });

  it("saves the choice on the response", async () => {
    const { result } = render({ schema, response });
    expect(result.current?.toggle.checked).toBe(false);

    act(() => result.current?.setSharePublicly(false));
    await waitFor(() => expect(result.current?.toggle.checked).toBe(true));
    await waitFor(() =>
      expect(sent).toEqual([["7", { sharePublicly: false }]]),
    );
    expect(result.current?.error).toBeNull();
  });

  it("goes back to what is saved when saving fails", async () => {
    answer = () => new Response(null, { status: 500 });
    const { result } = render({ schema, response });
    act(() => result.current?.setSharePublicly(false));
    await waitFor(() => expect(result.current?.error).not.toBeNull());
    expect(result.current?.toggle.checked).toBe(false);
  });

  it("keeps the choice on screen without a response to save it on", async () => {
    const { result } = render({ schema, response: null });
    act(() => result.current?.setSharePublicly(false));
    expect(result.current?.toggle.checked).toBe(true);
    expect(sent).toEqual([]);
  });
});

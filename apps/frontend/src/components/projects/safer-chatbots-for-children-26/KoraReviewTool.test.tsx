import { KoraReviewPhase, KoraWebViewMessage } from "@alliance/common/kora";
import { CONTENT_WARNING } from "@alliance/kora-review/categories";
import type { KoraReviewStateDto } from "@alliance/shared/client";
import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, expect, test } from "bun:test";
import sampleTranscript from "../../../../../../kora-review/samples/transcript.json";
import {
  closeKoraWebView,
  useKoraWebViewClose,
} from "../../../lib/koraWebView";
import { REVIEW_COPY } from "./copy";
import { KoraAssignmentReview } from "./KoraReviewTool";
import { KoraWebViewCloseStatus } from "./KoraWebViewCloseStatus";

let answerSave: () => Promise<Response>;
serveApi(
  routes({
    "PUT /kora/review/assignments/:id/export": () => answerSave(),
  }),
);

afterEach(() => {
  cleanup();
  delete window.ReactNativeWebView;
});

const state: KoraReviewStateDto = {
  phase: KoraReviewPhase.Reviewing,
  reviewerId: "rv1",
  collectProfile: false,
  optOutCategories: [],
  reviewed: false,
  extraReviews: 0,
  assignment: {
    id: "as1",
    extra: false,
    collectExitSurvey: true,
    budgetSeconds: null,
    transcripts: [
      {
        transcript: sampleTranscript,
        contentHash: `sha256:${"0".repeat(64)}`,
        estimatedSeconds: 120,
      },
    ],
    savedExport: null,
  },
};

function InApp({ tool = true }: { tool?: boolean }) {
  const close = useKoraWebViewClose(true);
  return (
    <>
      <KoraWebViewCloseStatus />
      {tool && (
        <KoraAssignmentReview
          state={state}
          onComplete={() => {}}
          onClose={() => close?.()}
        />
      )}
    </>
  );
}

const openReview = async () => {
  const sent: string[] = [];
  window.ReactNativeWebView = {
    postMessage: (message) => void sent.push(message),
  };
  const { container, rerender } = render(<InApp />, queryWrapper());
  fireEvent.click(
    await screen.findByRole("button", {
      name: CONTENT_WARNING.continueLabel,
    }),
  );
  const answer = (value: string) =>
    fireEvent.click(
      container.querySelector(`input[name$="-q0"][value="${value}"]`)!,
    );
  return { sent, answer, rerender };
};

const saved = () => Promise.resolve(Response.json({ removed: [] }));

test("closing in the app waits for the tool to save the latest answer", async () => {
  let land = () => {};
  answerSave = () =>
    new Promise((resolve) => (land = () => void resolve(saved())));
  const { sent, answer } = await openReview();
  answer("ok");
  fireEvent.click(screen.getByRole("button", { name: "Close task" }));
  await act(() => new Promise((r) => setTimeout(r, 20)));
  expect(sent).toEqual([KoraWebViewMessage.Ready]);
  land();
  await waitFor(() =>
    expect(sent).toEqual([KoraWebViewMessage.Ready, KoraWebViewMessage.Close]),
  );
});

test("closing in the app waits for the save of a tool that just unmounted", async () => {
  let land = () => {};
  answerSave = () =>
    new Promise((resolve) => (land = () => void resolve(saved())));
  const { sent, answer, rerender } = await openReview();
  answer("ok");
  rerender(<InApp tool={false} />);
  void closeKoraWebView();
  await act(() => new Promise((r) => setTimeout(r, 20)));
  expect(sent).toEqual([KoraWebViewMessage.Ready]);
  land();
  await waitFor(() =>
    expect(sent).toEqual([KoraWebViewMessage.Ready, KoraWebViewMessage.Close]),
  );
});

test("a later save clears a failed close's message, giving focus back from its buttons", async () => {
  answerSave = () => Promise.resolve(new Response(null, { status: 500 }));
  const { sent, answer } = await openReview();
  answer("ok");
  const closeButton = screen.getByRole("button", { name: "Close task" });
  closeButton.focus();
  fireEvent.click(closeButton);
  await screen.findByText(REVIEW_COPY.notSavedBeforeClose);
  const retry = screen.getByRole("button", { name: REVIEW_COPY.retrySave });
  expect(document.activeElement).toBe(retry);
  answerSave = saved;
  answer("not_ok");
  retry.focus();
  await waitFor(
    () =>
      expect(screen.queryByText(REVIEW_COPY.notSavedBeforeClose)).toBeNull(),
    { timeout: 3000 },
  );
  expect(screen.queryByText(REVIEW_COPY.saveFailed)).toBeNull();
  expect(document.activeElement).toBe(closeButton);
  expect(sent).toEqual([KoraWebViewMessage.Ready]);
});

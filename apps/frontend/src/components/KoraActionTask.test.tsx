import { KORA_REVIEW_PATH, KoraReviewPhase } from "@alliance/common/kora";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  KORA_ACTION_COPY,
  KORA_SHARE_COPY,
} from "@alliance/shared/lib/koraAction";
import {
  TaskFlowCompletionProvider,
  useHeldWhileTaskCompletes,
} from "@alliance/shared/lib/TaskFlowCompletionContext";
import { makeAction, makeViewer } from "@alliance/shared/lib/testFixtures";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test } from "bun:test";
import { useState } from "react";
import { MemoryRouter, useLocation } from "react-router";
import sampleTranscript from "../../../../kora-review/samples/transcript.json";
import { NavbarOptionsProvider } from "../lib/NavbarOptionsContext";
import KoraActionTask from "./KoraActionTask";

let phase: KoraReviewPhase;
let share: object | undefined;
let shareChoices: unknown[];
let started: boolean;

const action = makeAction({ taskKind: "kora_review", timeEstimate: 15 });

const SHARE_PREVIEWS = {
  ages: "Gabi D. reviewed 2 simulated chatbot conversations with children aged 7 and 15.",
  topics:
    "Gabi D. reviewed 2 simulated chatbot conversations about boundaries and peer pressure.",
  bench:
    "Gabi D. reviewed 2 simulated chatbot conversations to help test whether KORA Bench, which rates how safely AI chatbots talk to children, grades them the way people do.",
};

serveApi(
  routes({
    [`GET /actions/${action.id}/kora-review`]: () =>
      Response.json({
        phase,
        reviewerId: "rv1",
        collectProfile: false,
        optOutCategories: [],
        reviewed: phase === KoraReviewPhase.Finished,
        extraReviews: 0,
        assignment:
          phase === KoraReviewPhase.Reviewing
            ? {
                id: "as1",
                extra: false,
                size: 10,
                transcripts: [
                  {
                    transcript: sampleTranscript,
                    contentHash: `sha256:${"0".repeat(64)}`,
                  },
                ],
                savedExport: null,
              }
            : undefined,
      }),
    [`GET /actions/${action.id}/kora-review/progress`]: () =>
      Response.json({ started }),
    [`GET /actions/${action.id}/kora-review/share`]: () =>
      Response.json({ share }),
    [`PUT /actions/${action.id}/kora-review/share`]: async ({ request }) => {
      const body = await request.json();
      shareChoices.push(body);
      return Response.json({
        ...share,
        choice: body.choice,
        sharedStatement: SHARE_PREVIEWS.ages,
        sharedAt: new Date().toISOString(),
      });
    },
    "PUT /kora/review/assignments/as1/export": () =>
      Response.json({ completed: false, removed: [] }),
  }),
);

beforeEach(() => {
  phase = KoraReviewPhase.Reviewing;
  share = undefined;
  shareChoices = [];
  started = false;
});

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

/** Drops a task once it's complete, as the tasks page does. */
function Tasks({ action: shown }: { action: ReturnType<typeof makeAction> }) {
  const [live, setLive] = useState(true);
  const listed = useHeldWhileTaskCompletes(live);
  return (
    <>
      <button type="button" onClick={() => setLive(false)}>
        Refetch
      </button>
      {listed && <KoraActionTask action={shown} />}
    </>
  );
}

const renderTask = (shown: ReturnType<typeof makeAction>) =>
  render(
    <MemoryRouter initialEntries={["/start"]}>
      <QueryClientProvider client={new QueryClient()}>
        <NavbarOptionsProvider>
          <TaskFlowCompletionProvider>
            <Tasks action={shown} />
          </TaskFlowCompletionProvider>
          <Where />
        </NavbarOptionsProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );
const beginButton = () =>
  waitFor(() => {
    const button = screen.getByRole("button", { name: taskFlow.begin });
    expect(button.getAttribute("aria-busy")).toBe("false");
    return button;
  });
const begin = async () => fireEvent.click(await beginButton());

test("opens the review over the page, with a close button that brings it back", async () => {
  renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  expect(document.querySelector(".prog")?.textContent).toBe("1 of 10");
  fireEvent.click(
    screen.getAllByRole("button", { name: taskFlow.closeTask })[0]!,
  );
  await waitFor(() => expect(document.querySelector(".kr-app")).toBeNull());
  await beginButton();
});

test("continues a review already started, and one just left", async () => {
  renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  started = true;
  fireEvent.click(
    screen.getAllByRole("button", { name: taskFlow.closeTask })[0]!,
  );
  await screen.findByRole("button", { name: taskFlow.continue });
});

test("stays open when the action completes behind it, and leaves with it on closing", async () => {
  renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  fireEvent.click(screen.getByText("Refetch"));
  expect(document.querySelector(".kr-app")).not.toBeNull();
  fireEvent.click(
    screen.getAllByRole("button", { name: taskFlow.closeTask })[0]!,
  );
  await waitFor(() => expect(document.querySelector(".kr-app")).toBeNull());
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: taskFlow.begin })).toBeNull(),
  );
});

test("says the task is complete, and offers more reviews", async () => {
  phase = KoraReviewPhase.Finished;
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: taskFlow.complete });
  screen.getByText(KORA_ACTION_COPY.continueNote);
  fireEvent.click(
    screen.getByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  expect(screen.getByTestId("where").textContent).toBe(KORA_REVIEW_PATH);
});

test("asks whether to share, defaulting to Don't share, and saves the choice", async () => {
  phase = KoraReviewPhase.Finished;
  share = {
    choice: "none",
    sharedStatement: null,
    sharedAt: null,
    previews: SHARE_PREVIEWS,
  };
  renderTask(action);
  await begin();
  await screen.findByRole("group", { name: KORA_SHARE_COPY.question });
  expect(
    screen.getByRole<HTMLInputElement>("radio", { name: KORA_SHARE_COPY.none })
      .checked,
  ).toBe(true);
  screen.getByText(`“${SHARE_PREVIEWS.topics}”`);
  fireEvent.click(
    screen.getByRole("radio", { name: new RegExp(`^${KORA_SHARE_COPY.ages}`) }),
  );
  fireEvent.click(screen.getByRole("button", { name: KORA_SHARE_COPY.save }));
  await screen.findByText(KORA_SHARE_COPY.saved);
  expect(shareChoices).toEqual([{ choice: "ages" }]);
});

test("doesn't ask to share when there's no finished review", async () => {
  phase = KoraReviewPhase.NoneLeft;
  renderTask(action);
  await begin();
  await screen.findByText(KORA_ACTION_COPY.noneLeft);
  expect(screen.queryByRole("group")).toBeNull();
});

test("says when there is nothing to review, and leads back to the tasks", async () => {
  phase = KoraReviewPhase.NoneLeft;
  renderTask(action);
  await begin();
  await screen.findByText(KORA_ACTION_COPY.noneLeft);
  fireEvent.click(screen.getByRole("button", { name: taskFlow.viewTasks }));
  await waitFor(() =>
    expect(screen.getByTestId("where").textContent).toBe("/tasks"),
  );
});

test("offers to keep reviewing once the action is complete", () => {
  renderTask(
    makeAction({
      taskKind: "kora_review",
      viewer: makeViewer({ relation: "completed" }),
    }),
  );
  screen.getByText(KORA_ACTION_COPY.continueNote);
  fireEvent.click(
    screen.getByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  expect(screen.getByTestId("where").textContent).toBe(KORA_REVIEW_PATH);
});

test("offers no start when the member can't complete the action", () => {
  renderTask(
    makeAction({
      taskKind: "kora_review",
      viewer: makeViewer({ canComplete: false }),
    }),
  );
  expect(screen.queryByRole("button", { name: taskFlow.begin })).toBeNull();
});

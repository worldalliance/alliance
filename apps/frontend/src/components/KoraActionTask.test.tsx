import { GENERIC_FAILURE } from "@alliance/common/errorMessage";
import { KoraReviewPhase } from "@alliance/common/kora";
import {
  outputFieldPublicToggle,
  taskFlow,
  withdrawalOptions,
  withdrawFromAction,
} from "@alliance/shared/lib/copy";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import {
  TaskFlowCompletionProvider,
  useHeldWhileTaskCompletes,
} from "@alliance/shared/lib/TaskFlowCompletionContext";
import { makeAction, makeViewer } from "@alliance/shared/lib/testFixtures";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test } from "bun:test";
import { useState } from "react";
import { MemoryRouter, useLocation } from "react-router";
import sampleTranscript from "../../../../kora-review/samples/transcript.json";
import { AuthContext } from "../lib/AuthContext";
import { NavbarOptionsProvider } from "../lib/NavbarOptionsContext";
import { testAuthUser } from "../stories/testData";
import { authValue } from "../testing/authValue";
import { KORA_INTRO_BACK } from "./KoraActionIntro";
import KoraActionTask from "./KoraActionTask";
import { KORA_INTRO_PAGES } from "./koraIntroPages";

let phase: KoraReviewPhase;
let started: boolean;
let moreAvailable: boolean;
let moreLeft: boolean;
let moreRefused: boolean;
let extraPhase: KoraReviewPhase;
let withdrawals: unknown[];
let withdrawRefused: boolean;
let withdrawn: number;
let sharePublicly: boolean;
let shares: unknown[];
let shareRefused: boolean;

const SENTENCE = "I reviewed 2 transcripts about online safety.";
const koraOutput = () => ({
  output: {
    id: 0,
    formId: 0,
    answers: {},
    deviceType: null,
    publicAnswers: { "kora-review-output": true },
    visibilityValidatorResults: {},
    schemaSnapshot: {
      pages: [],
      outputViews: [
        {
          type: "default",
          id: "kora-review-output",
          blocks: [
            { type: "display", kind: "text", id: "sentence", text: SENTENCE },
          ],
        },
      ],
    },
  },
  sharePublicly,
});

const action = makeAction({ taskKind: "kora_review", timeEstimate: 15 });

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
                budgetSeconds: 900,
                transcripts: [
                  {
                    transcript: sampleTranscript,
                    contentHash: `sha256:${"0".repeat(64)}`,
                    estimatedSeconds: 300,
                  },
                ],
                savedExport: null,
              }
            : undefined,
      }),
    [`GET /actions/${action.id}/kora-review/progress`]: () =>
      Response.json({ started, moreAvailable }),
    "GET /kora/review": () =>
      Response.json({
        phase: extraPhase,
        reviewerId: "rv1",
        collectProfile: false,
        optOutCategories: [],
        reviewed: true,
        extraReviews: 0,
        assignment:
          extraPhase === KoraReviewPhase.Reviewing
            ? {
                id: "ex1",
                extra: true,
                budgetSeconds: null,
                transcripts: [
                  {
                    transcript: sampleTranscript,
                    contentHash: `sha256:${"0".repeat(64)}`,
                    estimatedSeconds: 300,
                  },
                ],
                savedExport: null,
              }
            : undefined,
      }),
    "POST /kora/review/more": () => {
      if (moreRefused) return new Response(null, { status: 500 });
      if (!moreLeft) moreAvailable = false;
      return Response.json({
        phase: moreLeft ? KoraReviewPhase.Reviewing : KoraReviewPhase.NoneLeft,
        reviewerId: "rv1",
        collectProfile: false,
        optOutCategories: [],
        reviewed: true,
        extraReviews: 0,
      });
    },
    "PUT /kora/review/assignments/as1/export": () =>
      Response.json({ completed: false, removed: [] }),
    [`GET /actions/${action.id}/kora-review/output`]: () =>
      Response.json(koraOutput()),
    [`POST /actions/${action.id}/kora-review/share`]: async ({ request }) => {
      if (shareRefused) return new Response(null, { status: 500 });
      const body: { sharePublicly: boolean } = await request.json();
      shares.push(body);
      sharePublicly = body.sharePublicly;
      return Response.json(koraOutput(), { status: 201 });
    },
    [`POST /actions/${action.id}/kora-review/withdraw`]: async ({
      request,
    }) => {
      if (withdrawRefused) return new Response(null, { status: 500 });
      withdrawals.push(await request.json());
      return Response.json({}, { status: 201 });
    },
  }),
);

const INTRO_KEY = `kora-intro-seen:${testAuthUser.id}:${action.id}`;
let member: typeof testAuthUser;

beforeEach(() => {
  phase = KoraReviewPhase.Reviewing;
  started = false;
  moreAvailable = false;
  moreLeft = true;
  moreRefused = false;
  extraPhase = KoraReviewPhase.Reviewing;
  withdrawals = [];
  withdrawRefused = false;
  withdrawn = 0;
  sharePublicly = true;
  shares = [];
  shareRefused = false;
  member = testAuthUser;
  localStorage.setItem(INTRO_KEY, "true");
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
      {listed && (
        <KoraActionTask action={shown} onWithdrawn={() => (withdrawn += 1)} />
      )}
    </>
  );
}

const renderTask = (shown: ReturnType<typeof makeAction>) =>
  render(
    <MemoryRouter initialEntries={["/start"]}>
      <SiteAppProvider>
        <QueryClientProvider client={new QueryClient()}>
          <AuthContext.Provider value={authValue({ user: member })}>
            <NavbarOptionsProvider>
              <TaskFlowCompletionProvider>
                <Tasks action={shown} />
              </TaskFlowCompletionProvider>
              <Where />
            </NavbarOptionsProvider>
          </AuthContext.Provider>
        </QueryClientProvider>
      </SiteAppProvider>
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
  expect(document.querySelector(".prog")?.textContent).toBe("0 reviewed");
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

const withdrawOutOfTime = async () => {
  await screen.findByRole("heading", { name: withdrawalOptions });
  fireEvent.click(screen.getByRole("button", { name: /more than 15 minutes/ }));
  fireEvent.click(screen.getByRole("button", { name: "Withdraw" }));
};
const OUT_OF_TIME = { outOfTime: true, isMoral: false, reason: "" };

test("withdraws before the review is opened", async () => {
  renderTask(action);
  await beginButton();
  fireEvent.click(screen.getByRole("button", { name: withdrawFromAction }));
  await withdrawOutOfTime();
  await waitFor(() => expect(withdrawn).toBe(1));
  expect(withdrawals).toEqual([OUT_OF_TIME]);
});

test("withdraws from inside the review, closing it", async () => {
  renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  fireEvent.click(
    screen.getAllByRole("button", { name: withdrawFromAction })[0]!,
  );
  await withdrawOutOfTime();
  await waitFor(() => expect(withdrawn).toBe(1));
  expect(withdrawals).toEqual([OUT_OF_TIME]);
  await waitFor(() => expect(document.querySelector(".kr-app")).toBeNull());
});

test("says so when a withdrawal fails, and stays", async () => {
  withdrawRefused = true;
  renderTask(action);
  await beginButton();
  fireEvent.click(screen.getByRole("button", { name: withdrawFromAction }));
  await withdrawOutOfTime();
  expect((await screen.findByRole("alert")).textContent).toBe(GENERIC_FAILURE);
  expect(withdrawn).toBe(0);
});

test("says the task is complete, and leads back to the tasks", async () => {
  phase = KoraReviewPhase.Finished;
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: taskFlow.complete });
  expect(screen.queryByRole("button", { name: /review more/i })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: taskFlow.viewTasks }));
  await waitFor(() =>
    expect(screen.getByTestId("where").textContent).toBe("/tasks"),
  );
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

test("shows the output once the action is complete, offering no more and no choice of who sees it", async () => {
  renderTask(completedAction());
  await screen.findByText(SENTENCE);
  expect(screen.queryByRole("button", { name: /review more/i })).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
});

const extraReviewShown = () =>
  waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());

test("offers more reviews on the completion screen while there are some, reviewing them in the same panel", async () => {
  phase = KoraReviewPhase.Finished;
  moreAvailable = true;
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: taskFlow.complete });
  fireEvent.click(
    await screen.findByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  await extraReviewShown();
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test("ends an extra review on the completion screen, without saying the task found nothing", async () => {
  moreAvailable = true;
  extraPhase = KoraReviewPhase.NoneLeft;
  renderTask(completedAction());
  fireEvent.click(
    await screen.findByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  await screen.findByRole("heading", { name: taskFlow.complete });
  expect(screen.queryByText(KORA_ACTION_COPY.noneLeft)).toBeNull();
  screen.getByRole("button", { name: taskFlow.viewTasks });
});

const completedAction = () =>
  makeAction({
    taskKind: "kora_review",
    viewer: makeViewer({ relation: "completed" }),
  });

test("offers more reviews on a completed task while there are some, reviewing them in the task's panel", async () => {
  moreAvailable = true;
  renderTask(completedAction());
  await screen.findByText(SENTENCE);
  fireEvent.click(
    await screen.findByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  await extraReviewShown();
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test("drops the offer of more reviews when none is left after all, staying on the task", async () => {
  moreAvailable = true;
  moreLeft = false;
  renderTask(completedAction());
  fireEvent.click(
    await screen.findByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  await waitFor(() =>
    expect(
      screen.queryByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
    ).toBeNull(),
  );
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test("says so when more reviews don't start, and stays on the task", async () => {
  moreAvailable = true;
  moreRefused = true;
  renderTask(completedAction());
  fireEvent.click(
    await screen.findByRole("button", { name: KORA_ACTION_COPY.reviewMore }),
  );
  expect((await screen.findByRole("alert")).textContent).toBe(GENERIC_FAILURE);
  expect(screen.getByTestId("where").textContent).toBe("/start");
});

test("offers no start when the member can't complete the action", () => {
  renderTask(
    makeAction({
      taskKind: "kora_review",
      viewer: makeViewer({ canComplete: false }),
    }),
  );
  expect(screen.queryByRole("button", { name: taskFlow.begin })).toBeNull();
  expect(screen.queryByRole("button", { name: withdrawFromAction })).toBeNull();
});

// The review mounts hidden behind the intro, and its own buttons share these names.
const introButton = (name: string) =>
  screen.getAllByRole("button", { name }).find((b) => !b.closest(".hidden"))!;

/** From the first intro page, steps through every later one by title, then continues to the review. */
const finishIntro = () => {
  for (const page of KORA_INTRO_PAGES.slice(1)) {
    fireEvent.click(introButton(taskFlow.next));
    screen.getByRole("heading", { name: page.title });
  }
  fireEvent.click(introButton(taskFlow.continue));
};

test("shows the intro pages first, until read, and again from the info button with the review kept", async () => {
  localStorage.removeItem(INTRO_KEY);
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: KORA_INTRO_PAGES[0]!.title });
  const review = () => document.querySelector(".kr-app")?.closest(".hidden");
  await waitFor(() => expect(review()).not.toBeNull());
  fireEvent.click(introButton(taskFlow.next));
  screen.getByRole("heading", { name: KORA_INTRO_PAGES[1]!.title });
  fireEvent.click(screen.getByRole("button", { name: taskFlow.back }));
  screen.getByRole("heading", { name: KORA_INTRO_PAGES[0]!.title });
  finishIntro();
  expect(review()).toBeNull();
  expect(localStorage.getItem(INTRO_KEY)).not.toBeNull();
  const kept = document.querySelector(".kr-app");

  fireEvent.click(
    screen.getAllByRole("button", { name: "About this project" })[0]!,
  );
  screen.getByRole("heading", { name: KORA_INTRO_PAGES[0]!.title });
  expect(review()).not.toBeNull();
  finishIntro();
  expect(document.querySelector(".kr-app")).toBe(kept);
});

test("closing the intro pages goes to the review, and counts them as read", async () => {
  localStorage.removeItem(INTRO_KEY);
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: KORA_INTRO_PAGES[0]!.title });
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  fireEvent.click(screen.getByRole("button", { name: KORA_INTRO_BACK }));
  expect(
    screen.queryByRole("heading", { name: KORA_INTRO_PAGES[0]!.title }),
  ).toBeNull();
  expect(document.querySelector(".kr-app")?.closest(".hidden")).toBeNull();
  expect(localStorage.getItem(INTRO_KEY)).not.toBeNull();
});

test("shows the intro pages to a member when another member on the same browser has read them", async () => {
  localStorage.removeItem(INTRO_KEY);
  const first = renderTask(action);
  await begin();
  fireEvent.click(await screen.findByRole("button", { name: KORA_INTRO_BACK }));
  first.unmount();

  member = { ...testAuthUser, id: testAuthUser.id + 1 };
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: KORA_INTRO_PAGES[0]!.title });
});

const hideToggle = () =>
  screen.findByRole("checkbox", { name: outputFieldPublicToggle.hidePublicly });

async function finishReview() {
  phase = KoraReviewPhase.Finished;
  renderTask(action);
  await begin();
  await screen.findByText(SENTENCE);
}

test("shows the output on the completion screen, and hides it from others when the member ticks the box", async () => {
  await finishReview();
  const toggle = await hideToggle();
  expect((toggle as HTMLInputElement).checked).toBe(false);

  fireEvent.click(toggle);
  await waitFor(() => expect(shares).toEqual([{ sharePublicly: false }]));
  await waitFor(() => expect((toggle as HTMLInputElement).checked).toBe(true));
});

test("shows a kept-private output on the completion screen, and shares it again", async () => {
  sharePublicly = false;
  await finishReview();
  const toggle = await hideToggle();
  expect((toggle as HTMLInputElement).checked).toBe(true);

  fireEvent.click(toggle);
  await waitFor(() => expect(shares).toEqual([{ sharePublicly: true }]));
});

test("says so when the share choice doesn't save", async () => {
  shareRefused = true;
  await finishReview();
  fireEvent.click(await hideToggle());
  expect((await screen.findByRole("alert")).textContent).toBe(GENERIC_FAILURE);
  expect(((await hideToggle()) as HTMLInputElement).checked).toBe(false);
});

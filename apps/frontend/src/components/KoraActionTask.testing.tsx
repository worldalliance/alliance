import { emptyTaskFormSchema } from "@alliance/common/forms/empty-task-form-schema";
import { KoraReviewPhase } from "@alliance/common/kora";
import { taskFlow } from "@alliance/shared/lib/copy";
import {
  TaskFlowCompletionProvider,
  useHeldWhileTaskCompletes,
} from "@alliance/shared/lib/TaskFlowCompletionContext";
import {
  TaskFlowReturnProvider,
  useTaskFlowReturn,
} from "@alliance/shared/lib/TaskFlowReturnContext";
import { makeAction, makeViewer } from "@alliance/shared/lib/testFixtures";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect } from "bun:test";
import { useEffect, useState } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import sampleTranscript from "../../../../kora-review/samples/transcript.json";
import { AuthContext } from "../lib/AuthContext";
import { NavbarOptionsProvider } from "../lib/NavbarOptionsContext";
import { testAuthUser } from "../stories/testData";
import { authValue } from "../testing/authValue";
import ActionTaskPanel from "./ActionTaskPanel";
import { stubTasksHomePreview } from "./taskflow/TasksHomePreview.testing";

const passingValidator = (): Response | Promise<Response> =>
  Response.json({ isValid: true }, { status: 201 });

const noSourceAnswers = (): Response | Promise<Response> =>
  new Response(null, { status: 404 });

/** What the served API answers, reset before each test. */
export const kora = {
  phase: KoraReviewPhase.Reviewing,
  started: false,
  moreAvailable: false,
  moreLeft: true,
  moreRefused: false,
  extraPhase: KoraReviewPhase.Reviewing,
  withdrawals: [] as unknown[],
  withdrawRefused: false,
  withdrawn: 0,
  sharePublicly: true,
  shares: [] as unknown[],
  shareRefused: false,
  wrapUps: [] as unknown[],
  wrapUpRefused: false,
  /** The action's task form pages, or null for an action with no task form. */
  introForm: null as
    | { fields: unknown[]; visibleIfFormula?: unknown; koraReview?: true }[]
    | null,
  introFormRefused: false,
  detailsRefused: false,
  nextDetailsRefused: false,
  reviewedKoraTranscript: false,
  contextRefused: false,
  /** The reply to any validator a condition runs. */
  validatorReply: passingValidator,
  /** The member's answers to any other form a condition reads. */
  sourceAnswersReply: noSourceAnswers,
  member: testAuthUser,
  /** The member's task list. */
  todo: [] as ReturnType<typeof makeAction>[],
  todoRefused: false,
  /** Answers the task list in place of `todo`. */
  todoReply: null as (() => Promise<Response>) | null,
};

export const SENTENCE = "I reviewed 2 transcripts about online safety.";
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
  sharePublicly: kora.sharePublicly,
});

export const action = makeAction({ taskKind: "kora_review", timeEstimate: 15 });

export const completedAction = () =>
  makeAction({
    taskKind: "kora_review",
    viewer: makeViewer({ relation: "completed" }),
  });

const INTRO_FORM_ID = 7;
const NEXT_FORM_ID = 8;

/** Another task of the member's, with a form the API serves. */
export const nextTask = makeAction({
  id: action.id + 1,
  name: "Write to your MP",
  taskFormId: NEXT_FORM_ID,
});

export const INTRO_KEY = `kora-intro-seen:${testAuthUser.id}:${action.id}`;

/** Serves a Kora review action's API to the calling test file, with its intro already read. */
export function serveKoraTask() {
  serveApi(
    routes({
      "GET /actions/loggedIn": () =>
        kora.todoRefused
          ? new Response(null, { status: 500 })
          : (kora.todoReply?.().then((reply) => reply.clone()) ??
            Response.json(kora.todo)),
      [`GET /actions/slug/${action.id}`]: () =>
        kora.detailsRefused
          ? new Response(null, { status: 500 })
          : Response.json({
              ...action,
              taskFormId: kora.introForm === null ? null : INTRO_FORM_ID,
            }),
      "GET /actions/slug/:id": ({ params }) => {
        if (kora.nextDetailsRefused) return new Response(null, { status: 500 });
        const listed = kora.todo.find((task) => String(task.id) === params.id);
        return listed
          ? Response.json(listed)
          : new Response(null, { status: 404 });
      },
      [`GET /tasks/slug/${INTRO_FORM_ID}`]: () =>
        kora.introFormRefused
          ? new Response(null, { status: 500 })
          : Response.json({
              id: INTRO_FORM_ID,
              title: "Intro",
              formSnapshotId: 1,
              schema: {
                ...emptyTaskFormSchema(),
                pages: (kora.introForm ?? []).map((page, index) => ({
                  id: `p${index}`,
                  ...page,
                })),
              },
            }),
      "GET /user/myvisibilitycontext": () =>
        kora.contextRefused
          ? new Response(null, { status: 403 })
          : Response.json({
              userHasCity: false,
              userPropertyHasValue: {},
              firstContractSignedAt: null,
              completedActionCount: 0,
              groupIds: [],
              reviewedKoraTranscript: kora.reviewedKoraTranscript,
            }),
      "POST /tasks/runValidator/:id": () => kora.validatorReply(),
      "GET /tasks/slug/:id": ({ params }) =>
        params.id === String(NEXT_FORM_ID)
          ? Response.json({
              id: NEXT_FORM_ID,
              title: "Next",
              formSnapshotId: 1,
              schema: {
                ...emptyTaskFormSchema(),
                pages: [
                  {
                    id: "n",
                    fields: [
                      { id: "t", type: "display", kind: "text", text: "Why" },
                    ],
                  },
                ],
              },
            })
          : new Response(null, { status: 404 }),
      "GET /tasks/draft/:id": () => Response.json({}),
      "GET /tasks/formDraft/:id": () => Response.json({}),
      "GET /tasks/myResponse/:id": () => kora.sourceAnswersReply(),
      [`GET /actions/${action.id}/kora-review`]: () =>
        Response.json({
          phase: kora.phase,
          reviewerId: "rv1",
          collectProfile: false,
          optOutCategories: [],
          reviewed: kora.phase === KoraReviewPhase.Finished,
          extraReviews: 0,
          assignment:
            kora.phase === KoraReviewPhase.Reviewing
              ? {
                  id: "as1",
                  extra: false,
                  collectExitSurvey: true,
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
      "GET /actions/:id/kora-review/progress": () =>
        Response.json({
          started: kora.started,
          moreAvailable: kora.moreAvailable,
        }),
      "GET /kora/review": () =>
        Response.json({
          phase: kora.extraPhase,
          reviewerId: "rv1",
          collectProfile: false,
          optOutCategories: [],
          reviewed: true,
          extraReviews: 0,
          assignment:
            kora.extraPhase === KoraReviewPhase.Reviewing
              ? {
                  id: "ex1",
                  extra: true,
                  collectExitSurvey: false,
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
        if (kora.moreRefused) return new Response(null, { status: 500 });
        if (!kora.moreLeft) kora.moreAvailable = false;
        return Response.json({
          phase: kora.moreLeft
            ? KoraReviewPhase.Reviewing
            : KoraReviewPhase.NoneLeft,
          reviewerId: "rv1",
          collectProfile: false,
          optOutCategories: [],
          reviewed: true,
          extraReviews: 0,
        });
      },
      "PUT /kora/review/assignments/as1/export": () =>
        Response.json({ completed: false, removed: [] }),
      // Never answers, leaving the tool waiting after the transcript it just saved.
      "POST /kora/review/assignments/as1/next": () =>
        new Promise<Response>(() => {}),
      [`GET /actions/${action.id}/kora-review/output`]: () =>
        Response.json(koraOutput()),
      [`POST /actions/${action.id}/kora-review/share`]: async ({ request }) => {
        if (kora.shareRefused) return new Response(null, { status: 500 });
        const body: { sharePublicly: boolean } = await request.json();
        kora.shares.push(body);
        kora.sharePublicly = body.sharePublicly;
        return Response.json(koraOutput(), { status: 201 });
      },
      [`POST /actions/${action.id}/kora-review/wrap-up`]: async ({
        request,
      }) => {
        if (kora.wrapUpRefused) return new Response(null, { status: 500 });
        kora.wrapUps.push(await request.json());
        return Response.json({}, { status: 201 });
      },
      [`POST /actions/${action.id}/kora-review/withdraw`]: async ({
        request,
      }) => {
        if (kora.withdrawRefused) return new Response(null, { status: 500 });
        kora.withdrawals.push(await request.json());
        return Response.json({}, { status: 201 });
      },
    }),
  );

  stubTasksHomePreview();
  beforeEach(() => {
    Object.assign(kora, {
      phase: KoraReviewPhase.Reviewing,
      started: false,
      moreAvailable: false,
      moreLeft: true,
      moreRefused: false,
      extraPhase: KoraReviewPhase.Reviewing,
      withdrawals: [],
      withdrawRefused: false,
      withdrawn: 0,
      sharePublicly: true,
      shares: [],
      shareRefused: false,
      wrapUps: [],
      wrapUpRefused: false,
      introForm: null,
      introFormRefused: false,
      detailsRefused: false,
      nextDetailsRefused: false,
      reviewedKoraTranscript: false,
      contextRefused: false,
      validatorReply: passingValidator,
      sourceAnswersReply: noSourceAnswers,
      member: testAuthUser,
      todo: [],
      todoRefused: false,
      todoReply: null,
    });
    localStorage.setItem(INTRO_KEY, "true");
  });
}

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
        <ActionTaskPanel
          action={shown}
          userRelation="none"
          onCompleteAction={() => {}}
          onOptOutAction={() => (kora.withdrawn += 1)}
          onDeadlinePassed={() => {}}
        />
      )}
    </>
  );
}

/** Leaves another task's completion screen for `actionId`, as its next-task card does. */
function Continue({ actionId }: { actionId: number }) {
  const { continueInto } = useTaskFlowReturn();
  useEffect(() => continueInto(actionId), [continueInto, actionId]);
  return null;
}

export const renderTask = (
  shown: ReturnType<typeof makeAction>,
  {
    path = "/start",
    continuing = false,
  }: { path?: string; continuing?: boolean } = {},
) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const page = (shown: ReturnType<typeof makeAction>) => (
    <MemoryRouter initialEntries={[path]}>
      <SiteAppProvider>
        <QueryClientProvider client={queryClient}>
          <AuthContext.Provider value={authValue({ user: kora.member })}>
            <NavbarOptionsProvider>
              <TaskFlowReturnProvider>
                {continuing ? <Continue actionId={shown.id} /> : null}
                <TaskFlowCompletionProvider>
                  <Routes>
                    <Route path="/invites" element={null} />
                    <Route path="*" element={<Tasks action={shown} />} />
                  </Routes>
                </TaskFlowCompletionProvider>
              </TaskFlowReturnProvider>
              <Where />
            </NavbarOptionsProvider>
          </AuthContext.Provider>
        </QueryClientProvider>
      </SiteAppProvider>
    </MemoryRouter>
  );
  const view = render(page(shown));
  return {
    ...view,
    queryClient,
    show: (other: ReturnType<typeof makeAction>) => view.rerender(page(other)),
  };
};
export const beginButton = () =>
  waitFor(() => {
    const button = screen.getByRole("button", { name: taskFlow.begin });
    expect(button.getAttribute("aria-busy")).toBe("false");
    return button;
  });
export const begin = async () => fireEvent.click(await beginButton());

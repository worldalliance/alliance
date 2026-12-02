import { KoraReviewPhase } from "@alliance/common/kora";
import type { ActionDto } from "@alliance/shared/client";
import { taskFlow } from "@alliance/shared/lib/copy";
import { KORA_ACTION_COPY } from "@alliance/shared/lib/koraAction";
import { TaskFlowCompletionProvider } from "@alliance/shared/lib/TaskFlowCompletionContext";
import { makeAction, makeViewer } from "@alliance/shared/lib/testFixtures";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test } from "bun:test";
import { MemoryRouter } from "react-router";
import { AuthContext } from "../lib/AuthContext";
import { NavbarOptionsProvider } from "../lib/NavbarOptionsContext";
import { testAuthUser } from "../stories/testData";
import { authValue } from "../testing/authValue";
import KoraActionTask from "./KoraActionTask";

let started: boolean;
let reviewOpened: boolean;

const action = makeAction({ taskKind: "kora_review", taskFormId: 7 });

const page = (id: string, heading: string, text: string) => ({
  id,
  fields: [
    { id: `${id}-h`, type: "display", kind: "header", text: heading },
    { id: `${id}-t`, type: "display", kind: "text", text },
  ],
});

serveApi(
  routes({
    "GET /tasks/slug/:id": () =>
      Response.json({
        id: 7,
        title: "Intro",
        formSnapshotId: 1,
        schema: {
          pages: [
            page("p1", "Why this matters", "Chatbots talk to children."),
            page("p2", "How to review", "Highlight what worries you."),
          ],
          outputViews: [],
        },
      }),
    "GET /user/mylocation": () => Response.json({ city: null }),
    [`GET /actions/${action.id}/kora-review`]: () => {
      reviewOpened = true;
      return Response.json({
        phase: KoraReviewPhase.NoneLeft,
        reviewerId: "rv1",
        collectProfile: false,
        optOutCategories: [],
        reviewed: false,
        extraReviews: 0,
      });
    },
    [`GET /actions/${action.id}/kora-review/progress`]: () =>
      Response.json({ started }),
  }),
);

beforeEach(() => {
  started = false;
  reviewOpened = false;
});

const renderTask = (shown: ActionDto) =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <SiteAppProvider>
          <AuthContext.Provider value={authValue({ user: testAuthUser })}>
            <NavbarOptionsProvider>
              <TaskFlowCompletionProvider>
                <KoraActionTask action={shown} />
              </TaskFlowCompletionProvider>
            </NavbarOptionsProvider>
          </AuthContext.Provider>
        </SiteAppProvider>
      </QueryClientProvider>
    </MemoryRouter>,
  );

const click = async (name: string) =>
  fireEvent.click(
    await waitFor(() => {
      const button = screen.getByRole("button", { name });
      expect(button.getAttribute("aria-busy")).not.toBe("true");
      return button;
    }),
  );

test("shows the task form's pages before the review, which comes after the last one", async () => {
  renderTask(action);
  await click(taskFlow.begin);
  await screen.findByText("Chatbots talk to children.");
  expect(reviewOpened).toBe(false);
  await click(taskFlow.next);
  await screen.findByText("Highlight what worries you.");
  expect(reviewOpened).toBe(false);
  await click(taskFlow.next);
  await screen.findByText(KORA_ACTION_COPY.noneLeft);
  expect(reviewOpened).toBe(true);
});

test("goes straight to the review once started, with the intro a button away", async () => {
  started = true;
  renderTask(action);
  await click(taskFlow.continue);
  await screen.findByText(KORA_ACTION_COPY.noneLeft);
  expect(screen.queryByText("Chatbots talk to children.")).toBeNull();
});

test("offers the intro again once the review is started", async () => {
  started = true;
  renderTask(action);
  await click(KORA_ACTION_COPY.viewIntro);
  await screen.findByText("Chatbots talk to children.");
  expect(reviewOpened).toBe(false);
});

test("previews the intro for staff, ending on a placeholder instead of a review", async () => {
  renderTask(
    makeAction({
      taskKind: "kora_review",
      taskFormId: 7,
      viewer: makeViewer({ staffPreview: true }),
    }),
  );
  await click(taskFlow.begin);
  await screen.findByText("Chatbots talk to children.");
  await click(taskFlow.next);
  await click(taskFlow.next);
  await screen.findByText(KORA_ACTION_COPY.previewNote);
  expect(reviewOpened).toBe(false);
});

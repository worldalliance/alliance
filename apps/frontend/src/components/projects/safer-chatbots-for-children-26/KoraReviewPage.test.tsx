import {
  KORA_PROJECT_PATH,
  KORA_REVIEW_PATH,
  KoraReviewPhase,
} from "@alliance/common/kora";
import type {
  KoraParticipantDto,
  KoraReviewStateDto,
} from "@alliance/shared/client";
import { makeUser } from "@alliance/shared/lib/testFixtures";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test } from "bun:test";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import sampleTranscript from "../../../../../../kora-review/samples/transcript.json";
import { AuthContext } from "../../../lib/AuthContext";
import { InviteSessionProvider } from "../../../site/invite/InviteSession";
import { authValue } from "../../../testing/authValue";
import { KORA_INTRO_BACK, koraIntroSeenKey } from "../../KoraActionIntro";
import { KORA_INTRO_PAGES } from "../../koraIntroPages";
import { REVIEW_COPY } from "./copy";
import KoraReviewPage from "./KoraReviewPage";

let participant: KoraParticipantDto | null;
let review: KoraReviewStateDto;
let moreRequests: number;

const HASH = `sha256:${"0".repeat(64)}`;
const reviewing = (extra = false): KoraReviewStateDto => ({
  phase: KoraReviewPhase.Reviewing,
  reviewerId: "rv1",
  collectProfile: true,
  optOutCategories: [],
  reviewed: extra,
  extraReviews: 0,
  assignment: {
    id: "as1",
    extra,
    collectExitSurvey: !extra,
    budgetSeconds: null,
    transcripts: [
      {
        transcript: sampleTranscript,
        contentHash: HASH,
        estimatedSeconds: 120,
      },
    ],
    savedExport: null,
  },
});
const summary = (
  phase: KoraReviewPhase,
  reviewed: boolean,
  extraReviews = 0,
): KoraReviewStateDto => ({
  phase,
  reviewerId: "rv1",
  collectProfile: false,
  optOutCategories: [],
  reviewed,
  extraReviews,
});

serveApi(
  routes({
    "GET /kora/me": () =>
      Response.json({ participant, pendingCode: null, signupPending: false }),
    "GET /kora/project": () => Response.json({ status: "active" }),
    "GET /kora/review": () => Response.json(review),
    "POST /kora/review/more": () => {
      moreRequests++;
      review = reviewing(true);
      return Response.json(review);
    },
  }),
);

const INTRO_KEY = koraIntroSeenKey.reviewer("rv1");

beforeEach(() => {
  localStorage.setItem(INTRO_KEY, "true");
  participant = { id: "p1", name: "Test Person", maskedContact: "•••0042" };
  review = reviewing();
  moreRequests = 0;
});

function Where() {
  const location = useLocation();
  return <p data-testid="where">{location.pathname + location.search}</p>;
}

const renderPage = (auth = authValue({})) =>
  render(
    <MemoryRouter initialEntries={[KORA_REVIEW_PATH]}>
      <SiteAppProvider>
        <QueryClientProvider client={new QueryClient()}>
          <AuthContext.Provider value={auth}>
            <InviteSessionProvider>
              <Routes>
                <Route path={KORA_REVIEW_PATH} element={<KoraReviewPage />} />
                <Route path={KORA_PROJECT_PATH} element={<Where />} />
                <Route path="/tasks" element={<Where />} />
              </Routes>
            </InviteSessionProvider>
          </AuthContext.Provider>
        </QueryClientProvider>
      </SiteAppProvider>
    </MemoryRouter>,
  );

test("sends a signed-out visitor to sign in on the project page, then back", async () => {
  participant = null;
  renderPage();
  expect((await screen.findByTestId("where")).textContent).toBe(
    `${KORA_PROJECT_PATH}?next=review`,
  );
});

test("mounts the review tool for the reviewer's assignment", async () => {
  const { container } = renderPage();
  await waitFor(() =>
    expect(container.querySelector(".kr-app")).not.toBeNull(),
  );
});

test("shows a participant the intro pages and video before the review, until read", async () => {
  localStorage.removeItem(INTRO_KEY);
  const { container, unmount } = renderPage();
  await screen.findByRole("heading", { name: KORA_INTRO_PAGES[0]!.title });
  await screen.findByLabelText(/^KORA introduction video/);
  await waitFor(() =>
    expect(
      container.querySelector(".kr-app")?.closest(".hidden"),
    ).not.toBeNull(),
  );
  fireEvent.click(screen.getByRole("button", { name: KORA_INTRO_BACK }));
  expect(container.querySelector(".kr-app")?.closest(".hidden")).toBeNull();
  unmount();

  renderPage();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  expect(
    screen.queryByRole("heading", { name: KORA_INTRO_PAGES[0]!.title }),
  ).toBeNull();
});

test("thanks a reviewer who finished, and starts extra reviews on request", async () => {
  review = summary(KoraReviewPhase.Finished, true, 4);
  const { container } = renderPage();

  await screen.findByRole("heading", { name: REVIEW_COPY.thanksHeading });
  screen.getByText(REVIEW_COPY.extraReviews(4));
  fireEvent.click(screen.getByRole("button", { name: REVIEW_COPY.reviewMore }));
  await waitFor(() =>
    expect(container.querySelector(".kr-app")).not.toBeNull(),
  );
  expect(moreRequests).toBe(1);
});

test("sends a member with no review open to their tasks", async () => {
  for (const phase of [KoraReviewPhase.Finished, KoraReviewPhase.NoneLeft]) {
    review = summary(phase, true, 4);
    const { unmount } = renderPage(authValue({ user: makeUser() }));
    await waitFor(() =>
      expect(screen.getByTestId("where").textContent).toBe("/tasks"),
    );
    expect(
      screen.queryByRole("heading", { name: REVIEW_COPY.thanksHeading }),
    ).toBeNull();
    unmount();
  }
  expect(moreRequests).toBe(0);
});

test("says there's nothing left, without thanking someone who hasn't reviewed", async () => {
  review = summary(KoraReviewPhase.NoneLeft, false);
  renderPage();
  await screen.findByText(REVIEW_COPY.noneLeft);
  expect(
    screen.queryByRole("heading", { name: REVIEW_COPY.thanksHeading }),
  ).toBeNull();
});

test("sends a reviewer back to the project page before the project is active", async () => {
  review = summary(KoraReviewPhase.NotActive, false);
  renderPage();
  expect((await screen.findByTestId("where")).textContent).toBe(
    KORA_PROJECT_PATH,
  );
});

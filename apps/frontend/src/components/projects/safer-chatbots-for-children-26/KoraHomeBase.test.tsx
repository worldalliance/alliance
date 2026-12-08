import {
  KORA_PROJECT_PATH,
  KORA_REVIEW_PATH,
  KoraReviewPhase,
  KoraUserBatchStatus,
} from "@alliance/common/kora";
import type { KoraHomeDto, KoraUserBatchDto } from "@alliance/shared/client";
import { makeAction } from "@alliance/shared/lib/testFixtures";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { SiteAppProvider } from "@alliance/sharedweb/ui/SiteAppProvider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, test } from "bun:test";
import { MemoryRouter, Route, Routes } from "react-router";
import { HOME_COPY } from "./copy";
import { KoraHomeBase } from "./KoraHomeBase";

let home: KoraHomeDto;
let homeFails: boolean;
let moreFails: boolean;
let moreRequests: number;
let stopped: string[];
let currentActionId: number | null;

const KORA_ACTION = makeAction({
  id: 7,
  taskKind: "kora_review",
  name: "Review chatbot conversations",
  shortDescription: "Help make chatbots safer.",
  image: "https://example.test/kora.png",
  body: "Background on the review.",
});

const future = new Date(Date.now() + 20 * 86_400_000).toISOString();
const row = (overrides: Partial<KoraUserBatchDto>): KoraUserBatchDto => ({
  id: "a1",
  status: KoraUserBatchStatus.Open,
  releasedAt: "2026-11-17T10:00:00.000Z",
  closesAt: future,
  progress: 0,
  remainingMinutes: null,
  ...overrides,
});
const offer = row({ id: null, status: KoraUserBatchStatus.Ready });

serveApi(
  routes({
    "GET /actions/kora-review/current": () =>
      Response.json({ actionId: currentActionId }),
    "GET /actions/slug/7": () => Response.json(KORA_ACTION),
    "GET /kora/review/home": () =>
      homeFails ? new Response(null, { status: 500 }) : Response.json(home),
    "POST /kora/review/assignments/a2/stop": () => {
      stopped.push("a2");
      home = { ...home, userBatches: [] };
      return new Response(null, { status: 204 });
    },
    "POST /kora/review/more": () => {
      moreRequests++;
      return moreFails
        ? new Response(null, { status: 500 })
        : Response.json({
            phase: KoraReviewPhase.Reviewing,
            reviewerId: "rv1",
            collectProfile: true,
            optOutCategories: [],
            reviewed: false,
            extraReviews: 0,
          });
    },
  }),
);

beforeEach(() => {
  currentActionId = KORA_ACTION.id;
  home = { totalRanked: 0, userBatches: [offer] };
  homeFails = false;
  moreFails = false;
  moreRequests = 0;
  stopped = [];
  localStorage.clear();
});

const renderHome = () =>
  render(
    <MemoryRouter initialEntries={[KORA_PROJECT_PATH]}>
      <SiteAppProvider>
        <QueryClientProvider client={new QueryClient()}>
          <Routes>
            <Route path={KORA_PROJECT_PATH} element={<KoraHomeBase />} />
            <Route path={KORA_REVIEW_PATH} element={<p>Review page</p>} />
          </Routes>
        </QueryClientProvider>
      </SiteAppProvider>
    </MemoryRouter>,
  );

test("offers a newcomer their first conversations under the action's own page content, with no example or table", async () => {
  renderHome();
  await screen.findByRole("heading", { level: 1, name: KORA_ACTION.name });
  expect(screen.getByText(KORA_ACTION.shortDescription)).toBeTruthy();
  expect(screen.getByText("Description")).toBeTruthy();
  expect(screen.getByText(KORA_ACTION.body)).toBeTruthy();
  expect(document.querySelector(`img[src="${KORA_ACTION.image}"]`)).toBeNull();
  expect(screen.queryByRole("link", { name: /example/i })).toBeNull();
  expect(screen.queryByText(/reviewed so far/)).toBeNull();
  expect(screen.queryByRole("table")).toBeNull();
  const intro = screen.getByText(HOME_COPY.startIntro);
  expect(screen.getByLabelText("Deadline")).toBeTruthy();
  expect(screen.getByText(/\(.+ left\)$/)).toBeTruthy();
  const startButton = screen.getByRole("button", { name: "Begin" });
  expect(
    intro.compareDocumentPosition(startButton) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();

  fireEvent.click(startButton);
  await screen.findByText("Review page");
  expect(moreRequests).toBe(1);
});

test("still offers the review before any action is open to the public", async () => {
  currentActionId = null;
  renderHome();
  await screen.findByRole("heading", { level: 1, name: HOME_COPY.title });
  expect(screen.getByRole("button", { name: "Begin" })).toBeTruthy();
  expect(screen.queryByText("Description")).toBeNull();
});

test("says when the conversations couldn't be started, and stays put", async () => {
  moreFails = true;
  renderHome();
  fireEvent.click(await screen.findByRole("button", { name: "Begin" }));
  expect((await screen.findByRole("alert")).textContent).toBe(
    HOME_COPY.startFailed,
  );
});

test("lists a returning participant's user-batches", async () => {
  home = {
    totalRanked: 13,
    userBatches: [
      row({ id: "a2", progress: 3, remainingMinutes: 5 }),
      row({ status: KoraUserBatchStatus.Done, progress: 10 }),
    ],
  };
  renderHome();
  await screen.findByRole("heading", { level: 1, name: KORA_ACTION.name });
  expect(screen.getByText("13 conversations reviewed so far")).toBeTruthy();

  const [, open, done] = within(screen.getByRole("table")).getAllByRole("row");
  expect(within(open).getByText("3 reviewed")).toBeTruthy();
  expect(within(done).getByText("10 reviewed")).toBeTruthy();
  expect(
    within(open).getByRole("link", { name: "Continue" }).getAttribute("href"),
  ).toBe(KORA_REVIEW_PATH);
  expect(within(done).getByText("Done")).toBeTruthy();
});

test("stops an open user-batch without a budget only once confirmed", async () => {
  home = { totalRanked: 3, userBatches: [row({ id: "a2", progress: 3 })] };
  renderHome();
  fireEvent.click(
    await screen.findByRole("button", { name: HOME_COPY.stopHere }),
  );
  expect(screen.getByText(HOME_COPY.stopConfirm)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: HOME_COPY.stopCancel }));
  expect(stopped).toEqual([]);

  fireEvent.click(screen.getByRole("button", { name: HOME_COPY.stopHere }));
  fireEvent.click(
    screen.getByRole("button", { name: HOME_COPY.stopConfirmButton }),
  );
  await screen.findByText("You’re all caught up");
  expect(stopped).toEqual(["a2"]);
});

test("offers no stop for an action's user-batch, and shows no minutes left", async () => {
  home = {
    totalRanked: 2,
    userBatches: [row({ progress: 2, remainingMinutes: 5 })],
  };
  renderHome();
  await screen.findByText("2 reviewed");
  expect(screen.queryByRole("button", { name: HOME_COPY.stopHere })).toBeNull();
});

test("says all caught up when nothing is open", async () => {
  home = {
    totalRanked: 10,
    userBatches: [row({ status: KoraUserBatchStatus.Done, progress: 10 })],
  };
  renderHome();
  await screen.findByText("You’re all caught up");
  expect(screen.queryByRole("button", { name: /rank/i })).toBeNull();
});

test("says so when the page can't load", async () => {
  homeFails = true;
  renderHome();
  expect(
    (await screen.findByRole("alert", {}, { timeout: 3000 })).textContent,
  ).toBe(HOME_COPY.loadFailed);
});

test("starts an offered user-batch from its row, after a closed one", async () => {
  home = {
    totalRanked: 4,
    userBatches: [
      offer,
      row({ status: KoraUserBatchStatus.Closed, progress: 4 }),
    ],
  };
  renderHome();
  const [, ready, closed] = within(
    await screen.findByRole("table"),
  ).getAllByRole("row");
  expect(within(closed).getByText("Closed")).toBeTruthy();
  expect(within(closed).queryByRole("button")).toBeNull();
  fireEvent.click(within(ready).getByRole("button", { name: "Start" }));
  await screen.findByText("Review page");
  expect(moreRequests).toBe(1);
});

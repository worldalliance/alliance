import { KORA_REVIEW_PATH } from "@alliance/common/kora";
import { expect, test } from "bun:test";
import { koraWebViewKeeps } from "./koraWebViewNavigation";

const page = {
  redeemUrl: "https://example.org/api/auth/web-handoff/redeem",
  path: "/actions/185/review",
};

test("keeps the handoff and the review it opened", () => {
  expect(
    koraWebViewKeeps({
      ...page,
      url: "https://example.org/api/auth/web-handoff/redeem?code=abc&next=%2Factions%2F185%2Freview",
    }),
  ).toBe(true);
  expect(
    koraWebViewKeeps({
      ...page,
      url: "https://example.org/actions/185/review",
    }),
  ).toBe(true);
  expect(
    koraWebViewKeeps({
      ...page,
      url: "http://localhost:6873/actions/185/review?x=1#top",
    }),
  ).toBe(true);
  expect(koraWebViewKeeps({ ...page, url: "about:blank" })).toBe(true);
});

test("keeps the project's review, which a finished action's review links to for more", () => {
  expect(
    koraWebViewKeeps({
      ...page,
      url: `https://example.org${KORA_REVIEW_PATH}`,
    }),
  ).toBe(true);
});

test("sends every other page to the phone's browser", () => {
  for (const url of [
    "https://kora.example/",
    "https://example.org/actions/139",
    "https://example.org/actions/185/review/extra",
    "https://example.org/login",
    "mailto:hello@example.org",
    "not a url",
  ]) {
    expect(koraWebViewKeeps({ ...page, url })).toBe(false);
  }
});

import { describe, expect, it } from "bun:test";
import {
  KORA_NEXT_TASK_PARAM,
  koraNextTask,
  koraOAuthErrorMessage,
  koraOpenTask,
  koraReviewOpensNextTask,
  KoraWebViewMessage,
} from "./kora";
import { OAuthError, OAuthProvider } from "./oauth";

describe("koraOAuthErrorMessage", () => {
  it("never sends a participant toward invites or member accounts", () => {
    for (const error of Object.values(OAuthError)) {
      expect(koraOAuthErrorMessage(OAuthProvider.Google, error)).not.toMatch(
        /invite|Alliance account|password/i,
      );
    }
  });

  it("offers a code when the provider has not verified the email", () => {
    expect(
      koraOAuthErrorMessage(OAuthProvider.Apple, OAuthError.EmailNotVerified),
    ).toBe(
      "Apple hasn’t verified that email address. Continue with your email or mobile number instead.",
    );
  });
});

it("round-trips the messages naming a task to the app, and tells them from each other and the rest", () => {
  expect(koraOpenTask.schema.parse(koraOpenTask.message(190))).toBe(190);
  expect(koraNextTask.schema.parse(koraNextTask.message(190))).toBe(190);
  for (const message of [
    "kora_open_task:",
    koraNextTask.message(190),
    KoraWebViewMessage.Close,
  ]) {
    expect(koraOpenTask.schema.safeParse(message).success).toBe(false);
  }
});

it("flags a review path, with or without a query, as able to open the next task", () => {
  expect(koraReviewOpensNextTask("/actions/1/review")).toBe(
    `/actions/1/review?${KORA_NEXT_TASK_PARAM}`,
  );
  expect(koraReviewOpensNextTask("/actions/1/review?more")).toBe(
    `/actions/1/review?more&${KORA_NEXT_TASK_PARAM}`,
  );
});

import { describe, expect, it } from "bun:test";
import {
  KORA_NEXT_TASK_PARAM,
  koraOAuthErrorMessage,
  koraOpenTaskMessage,
  koraOpenTaskSchema,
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

it("round-trips the message asking the app to open another task, and rejects anything else", () => {
  expect(koraOpenTaskSchema.parse(koraOpenTaskMessage(190))).toBe(190);
  expect(koraOpenTaskSchema.safeParse("kora_open_task:").success).toBe(false);
  expect(koraOpenTaskSchema.safeParse(KoraWebViewMessage.Close).success).toBe(
    false,
  );
});

it("flags a review path, with or without a query, as able to open the next task", () => {
  expect(koraReviewOpensNextTask("/actions/1/review")).toBe(
    `/actions/1/review?${KORA_NEXT_TASK_PARAM}`,
  );
  expect(koraReviewOpensNextTask("/actions/1/review?more")).toBe(
    `/actions/1/review?more&${KORA_NEXT_TASK_PARAM}`,
  );
});

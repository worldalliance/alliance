import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { testAuthUser } from "../stories/testData";
import { isPhoneStepDeferred, OnboardingStep, phoneStepHref } from "./flow";
import {
  agreement,
  CODE,
  confirmPhoneNumber,
  member,
  pathname,
  search,
  setUpOnboardingPage,
  step,
  stub,
  visit,
} from "./OnboardingPage.testing";
import { PHONE_HEADLINE, PHONE_REFUSED, PHONE_SKIP_LABEL } from "./PhoneStep";
import { walkthroughStartHref } from "./walkthrough/steps";

setUpOnboardingPage();

const joinToPhoneStep = async () => {
  stub.contract = agreement;
  visit(`/onboarding?step=${OnboardingStep.Agreement}`, member(false));
  fireEvent.change(await screen.findByLabelText("Sign your full name"), {
    target: { value: "Sam Member" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  await screen.findByText(PHONE_HEADLINE);
  expect(step()).toBe(OnboardingStep.Phone);
};

test("saves a signup that reaches the phone step before its account exists as at the agreement", async () => {
  stub.contract = agreement;
  stub.registerHeld = new Promise(() => {});
  localStorage.setItem(
    "alliance:onboarding-draft",
    JSON.stringify({
      email: "new@example.com",
      password: "s3cret-pass",
      step: OnboardingStep.Agreement,
      referralCode: null,
      savedAt: Date.now(),
    }),
  );
  visit(`/onboarding?step=${OnboardingStep.Agreement}`);
  fireEvent.change(await screen.findByLabelText("Sign your full name"), {
    target: { value: "Sam Member" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  await screen.findByText(PHONE_HEADLINE);

  expect(
    JSON.parse(localStorage.getItem("alliance:onboarding-draft") ?? "{}").step,
  ).toBe(OnboardingStep.Agreement);
});

test("asks for a phone number after the agreement, and enters the platform once its code is confirmed", async () => {
  await joinToPhoneStep();

  const next = screen.getByRole<HTMLButtonElement>("button", {
    name: /^Next/,
  });
  expect(next.disabled).toBe(true);

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "415" },
  });
  expect(next.disabled).toBe(true);

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));

  expect(await screen.findByText(/Enter the code we sent to/)).toBeTruthy();
  expect(stub.codeSends).toEqual(["+14155552671"]);
  expect(step()).toBe(OnboardingStep.Phone);

  fireEvent.change(screen.getByLabelText("Code"), {
    target: { value: CODE },
  });

  await waitFor(() =>
    expect(`${pathname()}${search()}`).toBe(walkthroughStartHref()),
  );
  expect(stub.codeVerifies).toEqual([CODE]);
});

test("keeps the member on the code after a wrong one, with the server's reason", async () => {
  await joinToPhoneStep();
  stub.verifyRefusal = {
    status: 400,
    error: "otp_wrong_code",
    message: "That code isn’t correct. Try again.",
  };

  await confirmPhoneNumber();

  expect(
    await screen.findByText("That code isn’t correct. Try again."),
  ).toBeTruthy();
  expect(screen.getByLabelText<HTMLInputElement>("Code").value).toBe("");
  expect(step()).toBe(OnboardingStep.Phone);
});

test("lets the member continue without a number after too many wrong codes", async () => {
  await joinToPhoneStep();
  stub.verifyRefusal = {
    status: 429,
    error: "otp_throttled",
    message: "Too many attempts. Try again in 15 minutes.",
  };

  await confirmPhoneNumber();
  fireEvent.click(
    await screen.findByRole("button", { name: new RegExp(PHONE_SKIP_LABEL) }),
  );

  await waitFor(() =>
    expect(`${pathname()}${search()}`).toBe(walkthroughStartHref()),
  );
});

test("goes back from the code to the number, keeping it", async () => {
  await joinToPhoneStep();
  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  await screen.findByLabelText("Code");

  fireEvent.click(screen.getByRole("button", { name: "Change number" }));

  expect(
    (await screen.findByLabelText<HTMLInputElement>("Phone number")).value,
  ).toContain("415");
  expect(step()).toBe(OnboardingStep.Phone);
});

test("returns a member the platform sent to the phone step to the page they opened", async () => {
  stub.contract = agreement;
  visit(phoneStepHref("/actions/5?tab=1"), member(true));
  await confirmPhoneNumber();

  await waitFor(() => expect(pathname()).toBe("/actions/5"));
  expect(search()).toBe("?tab=1");
});

test("offers a way to log out only to a member the platform sent to the phone step", async () => {
  stub.contract = agreement;
  const logout = jest.fn(() => Promise.resolve());
  visit(phoneStepHref("/tasks"), member(true), { logout });
  fireEvent.click(await screen.findByRole("button", { name: "Log out" }));
  expect(logout).toHaveBeenCalledTimes(1);
});

test("offers no way to log out during signup", async () => {
  await joinToPhoneStep();
  expect(screen.queryByRole("button", { name: "Log out" })).toBeNull();
});

test("lets a member the platform sent to the phone step in without a number for the visit once theirs is refused", async () => {
  stub.contract = agreement;
  stub.sendRefusal = {
    status: 503,
    error: "otp_delivery_failed",
    message: "We couldn’t send a code to this number.",
  };
  visit(phoneStepHref("/actions/5"), member(true));
  fireEvent.change(await screen.findByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  fireEvent.click(
    await screen.findByRole("button", { name: new RegExp(PHONE_SKIP_LABEL) }),
  );

  await waitFor(() => expect(pathname()).toBe("/actions/5"));
  expect(isPhoneStepDeferred(testAuthUser.id)).toBe(true);
});

test("lets a member who just registered in without a number for the visit once theirs is refused", async () => {
  stub.contract = agreement;
  stub.sendRefusal = {
    status: 503,
    error: "otp_delivery_failed",
    message: "We couldn’t send a code to this number.",
  };
  localStorage.setItem(
    "alliance:onboarding-draft",
    JSON.stringify({
      email: "new@example.com",
      password: "s3cret-pass",
      step: OnboardingStep.Agreement,
      referralCode: null,
      savedAt: Date.now(),
    }),
  );
  visit(`/onboarding?step=${OnboardingStep.Agreement}`);
  fireEvent.change(await screen.findByLabelText("Sign your full name"), {
    target: { value: "Sam Member" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  fireEvent.change(await screen.findByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  fireEvent.click(
    await screen.findByRole("button", { name: new RegExp(PHONE_SKIP_LABEL) }),
  );

  await waitFor(() => expect(isPhoneStepDeferred(testAuthUser.id)).toBe(true));
});

test("keeps a member the platform sent to the phone step there over a stale signup draft", async () => {
  localStorage.setItem(
    "alliance:onboarding-draft",
    JSON.stringify({
      email: "member@example.com",
      password: "a long password",
      step: OnboardingStep.Account,
      referralCode: null,
      savedAt: Date.now(),
    }),
  );
  stub.contract = agreement;
  const settleAuth = visit(phoneStepHref("/tasks"), undefined, {
    authLoading: true,
  });
  settleAuth(member(true));

  await screen.findByText(PHONE_HEADLINE);
  expect(step()).toBe(OnboardingStep.Phone);
});

test("gives a member who left at the phone step the first-task tour once the platform sends them back", async () => {
  await joinToPhoneStep();
  cleanup();

  visit(phoneStepHref("/tasks"), member(true));
  await confirmPhoneNumber();

  await waitFor(() =>
    expect(`${pathname()}${search()}`).toBe(walkthroughStartHref()),
  );
});

test("keeps a tour another member is owed from a member who signs in on the same browser", async () => {
  await joinToPhoneStep();
  cleanup();

  visit(phoneStepHref("/tasks"), { ...member(true), id: testAuthUser.id + 1 });
  await confirmPhoneNumber();

  await waitFor(() => expect(`${pathname()}${search()}`).toBe("/tasks"));
});

test("sends a member who reloaded on the phone step to their tasks, not the walkthrough", async () => {
  stub.contract = agreement;
  visit(`/onboarding?step=${OnboardingStep.Phone}`, member(true));

  await confirmPhoneNumber();

  await waitFor(() => expect(pathname()).toBe("/tasks"));
  expect(search()).toBe("");
});

test("shows the phone step while the agreement is still being signed, and texts the code once it is", async () => {
  let release = () => {};
  stub.signHeld = new Promise((resolve) => {
    release = resolve;
  });
  await joinToPhoneStep();

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(stub.codeSends).toEqual([]);

  release();
  expect(await screen.findByText(/Enter the code we sent to/)).toBeTruthy();
  expect(stub.codeSends).toHaveLength(1);
});

test("goes back from the phone step to the signed agreement without signing it again", async () => {
  await joinToPhoneStep();

  fireEvent.click(screen.getByRole("button", { name: /Back/ }));
  await waitFor(() => expect(step()).toBe(OnboardingStep.Agreement));
  expect(
    screen.getByLabelText<HTMLInputElement>("Sign your full name").readOnly,
  ).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  await screen.findByText(PHONE_HEADLINE);
  expect(step()).toBe(OnboardingStep.Phone);
  expect(stub.signatures).toBe(1);
});

test("keeps the agreement signed after a reload on the phone step", async () => {
  stub.contract = agreement;
  visit(`/onboarding?step=${OnboardingStep.Phone}`, member(true));
  await screen.findByText(PHONE_HEADLINE);

  fireEvent.click(screen.getByRole("button", { name: /Back/ }));
  await waitFor(() => expect(step()).toBe(OnboardingStep.Agreement));
  expect(screen.getByText("Agreement received")).toBeTruthy();
  expect(screen.queryByLabelText("Sign your full name")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));
  await screen.findByText(PHONE_HEADLINE);
  expect(stub.signatures).toBe(0);
});

test("lets the member try another number when the code request never reached the server", async () => {
  await joinToPhoneStep();
  stub.sendUnreachable = true;

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));

  expect(await screen.findByText(PHONE_REFUSED)).toBeTruthy();
  expect(step()).toBe(OnboardingStep.Phone);

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "4155552672" },
  });
  expect(screen.queryByText(PHONE_REFUSED)).toBeNull();
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: /^Next/ }).disabled,
  ).toBe(false);
});

test("lets the member continue without a number once a code can't be sent to theirs", async () => {
  await joinToPhoneStep();
  stub.sendRefusal = {
    status: 503,
    error: "otp_delivery_failed",
    message: "We couldn’t send a code to this number.",
  };

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /^Next/ }));

  expect(await screen.findByText(PHONE_REFUSED)).toBeTruthy();
  fireEvent.click(
    await screen.findByRole("button", { name: new RegExp(PHONE_SKIP_LABEL) }),
  );

  await waitFor(() =>
    expect(`${pathname()}${search()}`).toBe(walkthroughStartHref()),
  );
  expect(stub.codeVerifies).toEqual([]);
});

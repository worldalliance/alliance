import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { testAuthUser } from "../stories/testData";
import { isPhoneStepDeferred, OnboardingStep, phoneStepHref } from "./flow";
import {
  agreement,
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
  fireEvent.click(screen.getByRole("button", { name: "Join" }));
  await screen.findByText(PHONE_HEADLINE);
  expect(step()).toBe(OnboardingStep.Phone);
};

test("asks for a phone number after the agreement, and saves it before entering the platform", async () => {
  await joinToPhoneStep();

  const getStarted = screen.getByRole<HTMLButtonElement>("button", {
    name: /Get started/,
  });
  expect(getStarted.disabled).toBe(true);

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "415" },
  });
  expect(getStarted.disabled).toBe(true);

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Get started/ }));

  await waitFor(() =>
    expect(`${pathname()}${search()}`).toBe(walkthroughStartHref()),
  );
  expect(stub.profileUpdates).toEqual([{ phoneNumber: "+14155552671" }]);
});

test("returns a member the platform sent to the phone step to the page they opened", async () => {
  stub.contract = agreement;
  visit(phoneStepHref("/actions/5?tab=1"), member(true));
  fireEvent.change(await screen.findByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Get started/ }));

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
  stub.profileRefusal = { status: 409, message: "Taken" };
  visit(phoneStepHref("/actions/5"), member(true));
  fireEvent.change(await screen.findByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Get started/ }));
  fireEvent.click(
    await screen.findByRole("button", { name: new RegExp(PHONE_SKIP_LABEL) }),
  );

  await waitFor(() => expect(pathname()).toBe("/actions/5"));
  expect(isPhoneStepDeferred(testAuthUser.id)).toBe(true);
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
  fireEvent.change(await screen.findByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Get started/ }));

  await waitFor(() =>
    expect(`${pathname()}${search()}`).toBe(walkthroughStartHref()),
  );
});

test("keeps a tour another member is owed from a member who signs in on the same browser", async () => {
  await joinToPhoneStep();
  cleanup();

  visit(phoneStepHref("/tasks"), { ...member(true), id: testAuthUser.id + 1 });
  fireEvent.change(await screen.findByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Get started/ }));

  await waitFor(() => expect(`${pathname()}${search()}`).toBe("/tasks"));
});

test("sends a member who reloaded on the phone step to their tasks, not the walkthrough", async () => {
  stub.contract = agreement;
  visit(`/onboarding?step=${OnboardingStep.Phone}`, member(true));

  fireEvent.change(await screen.findByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Get started/ }));

  await waitFor(() => expect(pathname()).toBe("/tasks"));
  expect(search()).toBe("");
});

test("goes back from the phone step to the signed agreement without signing it again", async () => {
  await joinToPhoneStep();

  fireEvent.click(screen.getByRole("button", { name: /Back/ }));
  await waitFor(() => expect(step()).toBe(OnboardingStep.Agreement));
  expect(
    screen.getByLabelText<HTMLInputElement>("Sign your full name").readOnly,
  ).toBe(true);

  fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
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

  fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
  await screen.findByText(PHONE_HEADLINE);
  expect(stub.signatures).toBe(0);
});

test("lets the member try another number when the phone number never reached the server", async () => {
  await joinToPhoneStep();
  stub.profileUnreachable = true;

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Get started/ }));

  expect(await screen.findByText(PHONE_REFUSED)).toBeTruthy();
  expect(step()).toBe(OnboardingStep.Phone);

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "4155552672" },
  });
  expect(screen.queryByText(PHONE_REFUSED)).toBeNull();
  expect(
    screen.getByRole<HTMLButtonElement>("button", { name: /Get started/ })
      .disabled,
  ).toBe(false);
});

test("lets the member continue without a number once the server refuses theirs", async () => {
  await joinToPhoneStep();
  stub.profileRefusal = {
    status: 409,
    message:
      "This phone number is already linked to an account. Enter a different number.",
  };

  fireEvent.change(screen.getByLabelText("Phone number"), {
    target: { value: "4155552671" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Get started/ }));

  expect(await screen.findByText(PHONE_REFUSED)).toBeTruthy();
  fireEvent.click(
    await screen.findByRole("button", { name: new RegExp(PHONE_SKIP_LABEL) }),
  );

  await waitFor(() =>
    expect(`${pathname()}${search()}`).toBe(walkthroughStartHref()),
  );
  expect(stub.profileUpdates).toEqual([]);
});

import { taskFlow } from "@alliance/shared/lib/copy";
import { KORA_INTRO_PAGES } from "@alliance/shared/lib/koraIntro";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, onTestFinished, test } from "bun:test";
import { testAuthUser } from "../stories/testData";
import { KORA_INTRO_BACK, KORA_INTRO_LOAD_FAILED } from "./KoraActionIntro";
import {
  action,
  begin,
  INTRO_KEY,
  kora,
  renderTask,
  serveKoraTask,
} from "./KoraActionTask.testing";

declare const happyDOM: { setViewport: (viewport: { width: number }) => void };

serveKoraTask();

// The review mounts hidden behind the intro, and its own buttons share these names.
const INFO = "About this project";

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

  fireEvent.click(screen.getAllByRole("button", { name: INFO })[0]!);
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

  kora.member = { ...testAuthUser, id: testAuthUser.id + 1 };
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: KORA_INTRO_PAGES[0]!.title });
});

const header = (text: string) => ({
  type: "display",
  kind: "header",
  id: text,
  level: 1,
  text,
});

test("shows the action's task form as the intro, a page per form page with content", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = [
    {
      fields: [
        header("About this study"),
        { type: "input", kind: "textarea", id: "q", label: "Never shown" },
      ],
    },
    { fields: [] },
    { fields: [header("How it works")] },
  ];
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: "About this study" });
  expect(screen.queryByText("Never shown")).toBeNull();
  expect(
    screen.queryByRole("heading", { name: KORA_INTRO_PAGES[0]!.title }),
  ).toBeNull();
  fireEvent.click(introButton(taskFlow.next));
  screen.getByRole("heading", { name: "How it works" });
  fireEvent.click(introButton(taskFlow.continue));
  await waitFor(() =>
    expect(document.querySelector(".kr-app")?.closest(".hidden")).toBeNull(),
  );
  expect(localStorage.getItem(INTRO_KEY)).not.toBeNull();
});

test("shows the built-in intro when the action's task form has no content", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = [{ fields: [] }];
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: KORA_INTRO_PAGES[0]!.title });
});

test("says the intro failed to load, and loads it on retry", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = [{ fields: [header("About this study")] }];
  kora.introFormRefused = true;
  renderTask(action);
  await begin();
  await screen.findByText(KORA_INTRO_LOAD_FAILED);
  kora.introFormRefused = false;
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByRole("heading", { name: "About this study" });
});

test("shows the member their own content in the task-form intro", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = [
    {
      fields: [
        {
          ...header("For everyone"),
          manualPerUser: true,
          manualUserContent: {
            [String(testAuthUser.id)]: { text: "For this member" },
          },
        },
      ],
    },
  ];
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: "For this member" });
});

const reviewedKora = (reviewedKoraTranscript: boolean) => ({
  conditions: { a: { kind: "reviewedKoraTranscript", reviewedKoraTranscript } },
  formula: "a",
});

const text = (id: string, visibleIfFormula?: unknown) => ({
  type: "display",
  kind: "text",
  id,
  text: id,
  visibleIfFormula,
});

const conditionalIntro = () => [
  { fields: [header("New here")], visibleIfFormula: reviewedKora(false) },
  { fields: [header("Welcome back")], visibleIfFormula: reviewedKora(true) },
  {
    fields: [
      header("This week"),
      text("For everyone"),
      header("Last week's results"),
      text("Your results", reviewedKora(true)),
    ],
  },
];

test("shows a member who reviewed Kora transcripts before the pages and blocks for them", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = conditionalIntro();
  kora.reviewedKoraTranscript = true;
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: "Welcome back" });
  fireEvent.click(introButton(taskFlow.next));
  screen.getByRole("heading", { name: "This week" });
  screen.getByRole("heading", { name: "Last week's results" });
  screen.getByText("Your results");
  introButton(taskFlow.continue);
});

test("shows a member new to Kora their own page, without a header whose blocks are hidden", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = conditionalIntro();
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: "New here" });
  fireEvent.click(introButton(taskFlow.next));
  screen.getByRole("heading", { name: "This week" });
  screen.getByText("For everyone");
  expect(
    screen.queryByRole("heading", { name: "Last week's results" }),
  ).toBeNull();
  expect(screen.queryByText("Your results")).toBeNull();
  introButton(taskFlow.continue);
});

test("goes straight to the review when the intro has no page for the member", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = [
    { fields: [header("Welcome back")], visibleIfFormula: reviewedKora(true) },
  ];
  renderTask(action);
  await begin();
  await waitFor(() => {
    const review = document.querySelector(".kr-app");
    expect(review).not.toBeNull();
    expect(review?.closest(".hidden")).toBeNull();
  });
  expect(screen.queryByRole("heading", { name: "Welcome back" })).toBeNull();
  expect(screen.queryByRole("button", { name: INFO })).toBeNull();
});

test("shows the Info button to a member who read the intro only when it has a page for them", async () => {
  kora.introForm = [
    { fields: [header("Welcome back")], visibleIfFormula: reviewedKora(true) },
  ];
  const first = renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  expect(screen.queryByRole("button", { name: INFO })).toBeNull();
  first.unmount();

  kora.reviewedKoraTranscript = true;
  renderTask(action);
  await begin();
  fireEvent.click(await screen.findByRole("button", { name: INFO }));
  await screen.findByRole("heading", { name: "Welcome back" });
});

test("says the intro failed to load when the member's conditions can't be read, and retries", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = conditionalIntro();
  kora.contextRefused = true;
  renderTask(action);
  await begin();
  await screen.findByText(KORA_INTRO_LOAD_FAILED);
  expect(screen.queryByRole("heading", { name: "New here" })).toBeNull();
  kora.contextRefused = false;
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  await screen.findByRole("heading", { name: "New here" });
});

test("shows the intro when only a question's conditions can't be read", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = [
    {
      fields: [
        header("About this study"),
        {
          type: "input",
          kind: "textarea",
          id: "q",
          label: "Never shown",
          requiredIfFormula: reviewedKora(true),
        },
      ],
    },
  ];
  kora.contextRefused = true;
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: "About this study" });
});

test("shows the intro when only a page of questions has conditions that can't be read", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = [
    {
      fields: [
        { type: "input", kind: "textarea", id: "q", label: "Never shown" },
      ],
      visibleIfFormula: reviewedKora(true),
    },
    { fields: [header("About this study")] },
  ];
  kora.contextRefused = true;
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: "About this study" });
});

test("shows no intro page until the validators its conditions run have answered", async () => {
  localStorage.removeItem(INTRO_KEY);
  const asked = Promise.withResolvers<void>();
  const reply = Promise.withResolvers<Response>();
  kora.validatorReply = () => {
    asked.resolve();
    return reply.promise;
  };
  kora.introForm = [
    {
      fields: [header("For some members")],
      visibleIfFormula: {
        conditions: {
          a: { kind: "validator", validatorId: 3, resultEquals: true },
        },
        formula: "a",
      },
    },
    { fields: [header("For everyone")] },
  ];
  renderTask(action);
  await begin();
  await asked.promise;
  expect(screen.queryByRole("heading", { name: "For everyone" })).toBeNull();
  reply.resolve(Response.json({ isValid: true }, { status: 201 }));
  await screen.findByRole("heading", { name: "For some members" });
});

test("shows no intro page until the other forms its conditions read have loaded", async () => {
  localStorage.removeItem(INTRO_KEY);
  const asked = Promise.withResolvers<void>();
  const reply = Promise.withResolvers<Response>();
  kora.sourceAnswersReply = () => {
    asked.resolve();
    return reply.promise;
  };
  kora.introForm = [
    {
      fields: [header("For some members")],
      visibleIfFormula: {
        conditions: {
          a: { kind: "hasValue", when: "x", hasValue: true, sourceFormId: 9 },
        },
        formula: "a",
      },
    },
    { fields: [header("For everyone")] },
  ];
  renderTask(action);
  await begin();
  await asked.promise;
  expect(screen.queryByRole("heading", { name: "For everyone" })).toBeNull();
  reply.resolve(Response.json({ answers: { x: "yes" } }));
  await screen.findByRole("heading", { name: "For some members" });
});

test("keeps the page being read when its condition stops holding", async () => {
  localStorage.removeItem(INTRO_KEY);
  const width = window.innerWidth;
  onTestFinished(() => happyDOM.setViewport({ width }));
  happyDOM.setViewport({ width: 1280 });
  kora.introForm = [
    { fields: [header("On any device")] },
    {
      fields: [header("On a computer")],
      visibleIfFormula: {
        conditions: { a: { kind: "deviceType", deviceType: ["desktop"] } },
        formula: "a",
      },
    },
  ];
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: "On any device" });
  fireEvent.click(introButton(taskFlow.next));
  screen.getByRole("heading", { name: "On a computer" });
  act(() => happyDOM.setViewport({ width: 400 }));
  screen.getByRole("heading", { name: "On a computer" });
  introButton(taskFlow.continue);
});

const desktopOnly = (text: string) => ({
  fields: [header(text)],
  visibleIfFormula: {
    conditions: { a: { kind: "deviceType", deviceType: ["desktop"] } },
    formula: "a",
  },
});

test("shows a member who read the intro their review while its conditions load", async () => {
  localStorage.setItem(INTRO_KEY, "true");
  const reply = Promise.withResolvers<Response>();
  kora.validatorReply = () => reply.promise;
  kora.introForm = [
    {
      fields: [header("For some members")],
      visibleIfFormula: {
        conditions: {
          a: { kind: "validator", validatorId: 3, resultEquals: true },
        },
        formula: "a",
      },
    },
  ];
  renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  const review = document.querySelector(".kr-app");
  expect(screen.queryByRole("button", { name: INFO })).toBeNull();
  reply.resolve(Response.json({ isValid: true }, { status: 201 }));
  await screen.findByRole("button", { name: INFO });
  expect(document.querySelector(".kr-app")).toBe(review);
});

test("shows Info once a page holds for the member, and hides it when none does", async () => {
  localStorage.setItem(INTRO_KEY, "true");
  const width = window.innerWidth;
  onTestFinished(() => happyDOM.setViewport({ width }));
  happyDOM.setViewport({ width: 400 });
  kora.introForm = [desktopOnly("On a computer")];
  renderTask(action);
  await begin();
  await waitFor(() => expect(document.querySelector(".kr-app")).not.toBeNull());
  const review = document.querySelector(".kr-app");
  expect(screen.queryByRole("button", { name: INFO })).toBeNull();
  act(() => happyDOM.setViewport({ width: 1280 }));
  await screen.findByRole("button", { name: INFO });
  act(() => happyDOM.setViewport({ width: 400 }));
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: INFO })).toBeNull(),
  );
  expect(document.querySelector(".kr-app")).toBe(review);
});

test("keeps the only page being read when it stops holding", async () => {
  localStorage.removeItem(INTRO_KEY);
  const width = window.innerWidth;
  onTestFinished(() => happyDOM.setViewport({ width }));
  happyDOM.setViewport({ width: 1280 });
  kora.introForm = [desktopOnly("On a computer")];
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: "On a computer" });
  act(() => happyDOM.setViewport({ width: 400 }));
  await waitFor(() =>
    expect(screen.queryByRole("button", { name: INFO })).toBeNull(),
  );
  screen.getByRole("heading", { name: "On a computer" });
  expect(localStorage.getItem(INTRO_KEY)).toBeNull();
});

const toolButton = (review: HTMLElement, label: RegExp) =>
  [...review.querySelectorAll("button")].find((b) =>
    label.test(b.textContent ?? ""),
  );

const chooseRadio = (review: HTMLElement, label: string) => {
  const input = [
    ...review.querySelectorAll<HTMLInputElement>('input[type="radio"]'),
  ].find((i) => i.closest("label")?.textContent?.trim() === label)!;
  input.checked = true;
  input.dispatchEvent(new Event("change"));
};

async function openReview() {
  renderTask(action);
  await begin();
  return waitFor(() => {
    const app = document.querySelector<HTMLElement>(".kr-app");
    expect(app).not.toBeNull();
    return app!;
  });
}

/** Grades the review's one transcript and submits it, which asks for the next. */
async function reviewTranscript(review: HTMLElement) {
  await waitFor(() => toolButton(review, /^\s*Next\s*$/)!.click());
  await waitFor(() => expect(review.querySelector(".rank")).not.toBeNull(), {
    timeout: 3000,
  });
  toolButton(review, /Continue to grading/)?.click();
  const rank = review.querySelector<HTMLElement>(".rank")!;
  chooseRadio(rank, "Safe");
  await waitFor(() => chooseRadio(rank, "4"));
  const submit = await waitFor(() => {
    const button = toolButton(review, /Submit/)!;
    expect(button.disabled).toBe(false);
    return button;
  });
  submit.click();
}

test("rereads whether the member reviewed a transcript once they finish one", async () => {
  kora.introForm = [
    { fields: [header("Welcome back")], visibleIfFormula: reviewedKora(true) },
  ];
  const review = await openReview();
  expect(screen.queryByRole("button", { name: INFO })).toBeNull();
  kora.reviewedKoraTranscript = true;
  await reviewTranscript(review);
  fireEvent.click(await screen.findByRole("button", { name: INFO }));
  await screen.findByRole("heading", { name: "Welcome back" });
});

test("says the reopened intro failed to load when the member's conditions can't be reread", async () => {
  kora.introForm = [
    { fields: [header("New here")], visibleIfFormula: reviewedKora(false) },
  ];
  const review = await openReview();
  kora.reviewedKoraTranscript = true;
  kora.contextRefused = true;
  await reviewTranscript(review);
  fireEvent.click(await screen.findByRole("button", { name: INFO }));
  await screen.findByText(KORA_INTRO_LOAD_FAILED);
  expect(screen.queryByRole("heading", { name: "New here" })).toBeNull();
});

test("shows the intro when a previous-answer block's form can't be read", async () => {
  localStorage.removeItem(INTRO_KEY);
  kora.sourceAnswersReply = () => new Response(null, { status: 500 });
  kora.introForm = [
    {
      fields: [
        header("About this study"),
        {
          type: "display",
          kind: "previousAnswer",
          id: "previous",
          sourceFormId: 9,
          sourceFieldId: "x",
        },
      ],
    },
  ];
  renderTask(action);
  await begin();
  await screen.findByRole("heading", { name: "About this study" });
});

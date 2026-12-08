import { taskFlow } from "@alliance/shared/lib/copy";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import { expect, test } from "bun:test";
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
import { KORA_INTRO_PAGES } from "./koraIntroPages";

serveKoraTask();

// The review mounts hidden behind the intro, and its own buttons share these names.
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

  fireEvent.click(
    screen.getAllByRole("button", { name: "About this project" })[0]!,
  );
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

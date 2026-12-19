import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { beforeEach, expect, test } from "bun:test";
import { KORA_INTRO_BACK, KORA_INTRO_LOAD_FAILED } from "./KoraActionIntro";
import {
  action,
  begin,
  INTRO_KEY,
  kora,
  renderTask,
  serveKoraTask,
} from "./KoraActionTask.testing";

serveKoraTask();

const HEADING = "About this study";
const readable = [
  { fields: [{ type: "display", kind: "header", id: "h", text: HEADING }] },
];
const unreadable = [
  { fields: [{ type: "display", kind: "hologram", id: "h" }] },
];
const intro = () => screen.findByRole("heading", { name: HEADING });
const settle = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 100)));

beforeEach(() => {
  localStorage.removeItem(INTRO_KEY);
  kora.introForm = readable;
});

const REFUSALS = [
  { part: "details", refused: "detailsRefused" },
  { part: "form", refused: "introFormRefused" },
] as const;

test.each(REFUSALS)(
  "says the intro failed to load when the task's $part can't, and loads it on retry",
  async ({ refused }) => {
    kora[refused] = true;
    renderTask(action);
    await begin();
    await screen.findByText(KORA_INTRO_LOAD_FAILED);
    kora[refused] = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await intro();
  },
);

test.each(REFUSALS)(
  "keeps the page being read when the task's $part fails to refetch",
  async ({ refused }) => {
    const { queryClient } = renderTask(action);
    await begin();
    const heading = await intro();
    kora[refused] = true;
    await act(() => queryClient.refetchQueries());
    await settle();
    expect(heading.isConnected).toBe(true);
    expect(screen.queryByText(KORA_INTRO_LOAD_FAILED)).toBeNull();
  },
);

test("shows an intro the member closed unread once this build can read it", async () => {
  kora.introForm = unreadable;
  renderTask(action);
  await begin();
  await screen.findByText(KORA_INTRO_LOAD_FAILED);
  fireEvent.click(screen.getByRole("button", { name: KORA_INTRO_BACK }));
  expect(screen.queryByText(KORA_INTRO_LOAD_FAILED)).toBeNull();
  cleanup();

  kora.introForm = readable;
  renderTask(action);
  await begin();
  await intro();
});

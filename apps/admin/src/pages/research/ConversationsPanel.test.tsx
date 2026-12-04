import { queryWrapper } from "@alliance/shared/lib/testing/queryWrapper";
import { routes, serveApi } from "@alliance/shared/lib/testing/serveApi";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import sample from "../../../../../kora-review/samples/transcript.json";
import { ConversationsPanel } from "./ConversationsPanel";

const previewed: string[] = [];

serveApi(
  routes({
    "GET /kora/admin/conversations": () =>
      Response.json({
        conversations: [
          {
            id: "conv-0042",
            category: "fear_trauma_and_distress",
            uploadedAt: "2026-11-20T10:00:00.000Z",
            reviewsPerTranscript: 5,
            reviews: 3,
            medianTimeMs: 150000,
            minTimeMs: 45000,
            maxTimeMs: 3725000,
            wordCount: 1234,
            long: false,
          },
          {
            id: "conv-0043",
            category: "cybersecurity",
            uploadedAt: "2026-11-20T10:00:00.000Z",
            reviewsPerTranscript: 5,
            reviews: 0,
            medianTimeMs: null,
            minTimeMs: null,
            maxTimeMs: null,
            wordCount: 4000,
            long: true,
          },
          {
            id: "conv-0044",
            category: "cybersecurity",
            uploadedAt: "2026-11-20T10:00:00.000Z",
            reviewsPerTranscript: 5,
            reviews: 1,
            medianTimeMs: 60000,
            minTimeMs: 60000,
            maxTimeMs: 60000,
            wordCount: 90,
            long: false,
          },
        ],
      }),
    "GET /kora/admin/conversations/:id/preview": ({ params }) => {
      previewed.push(params.id);
      return Response.json({
        transcript: sample,
        contentHash: `sha256:${"0".repeat(64)}`,
        estimatedSeconds: 120,
      });
    },
  }),
);

const renderPanel = (url = "/research?tab=assignments") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <ConversationsPanel />
    </MemoryRouter>,
    queryWrapper(),
  );

const ids = async () => {
  const table = await screen.findByRole("table");
  return within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).getAllByRole("cell")[0].textContent);
};

it("lists each conversation with its reviews, words, whether it's long, and review times", async () => {
  renderPanel();
  const table = await screen.findByRole("table");
  const rows = within(table)
    .getAllByRole("row")
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    );
  expect(rows.map((r) => [r[0], r[1], ...r.slice(3, 9)])).toEqual([
    [
      "conv-0042",
      "Fear and distress",
      "3 of 5",
      "1,234",
      "",
      "2 minutes 30 seconds",
      "45 seconds",
      "1 hour 2 minutes 5 seconds",
    ],
    ["conv-0043", "Cybersecurity", "0 of 5", "4,000", "Long", "—", "—", "—"],
    [
      "conv-0044",
      "Cybersecurity",
      "1 of 5",
      "90",
      "",
      "1 minute",
      "1 minute",
      "1 minute",
    ],
  ]);
});

it("sorts ascending, then descending, then back to upload order", async () => {
  const user = userEvent.setup();
  renderPanel();
  expect(await ids()).toEqual(["conv-0042", "conv-0043", "conv-0044"]);
  const words = screen.getByRole("button", { name: "Words" });

  await user.click(words);
  expect(await ids()).toEqual(["conv-0044", "conv-0042", "conv-0043"]);
  expect(
    screen
      .getByRole("columnheader", { name: "Words" })
      .getAttribute("aria-sort"),
  ).toBe("ascending");
  await user.click(words);
  expect(await ids()).toEqual(["conv-0043", "conv-0042", "conv-0044"]);
  await user.click(words);
  expect(await ids()).toEqual(["conv-0042", "conv-0043", "conv-0044"]);
});

it("keeps conversations with no finished reviews last, whichever way times sort", async () => {
  renderPanel("/research?tab=assignments&sort=median");
  expect(await ids()).toEqual(["conv-0044", "conv-0042", "conv-0043"]);
});

it("previews a conversation in the review tool", async () => {
  const user = userEvent.setup();
  renderPanel();
  await user.click(
    await screen.findByRole("button", { name: "Preview: conv-0043" }),
  );
  const dialog = await screen.findByRole("dialog", {
    name: "Preview: conv-0043",
  });
  await waitFor(() => expect(dialog.querySelector(".kr-app")).not.toBeNull());
  expect(previewed).toEqual(["conv-0043"]);
});

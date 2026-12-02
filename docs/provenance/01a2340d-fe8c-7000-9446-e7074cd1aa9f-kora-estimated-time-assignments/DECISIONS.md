# Decisions

## Assumptions kept from existing code

- Category grouping in `pickNext` (`server/src/kora/kora-assignment-pick.ts`) stays: stay in the last category up to `MAX_PER_CATEGORY`, then prefer categories under the cap. Candidates that don't fit the remaining budget are dropped before those pools are built, so the budget is never exceeded just to keep a topic together. (agent decision; the grouping is reconstructed from existing code)
- Release after 24 hours without activity, batch close dates and the deficit rule (`COUNTED_REVIEWS`) are unchanged. (reconstructed from existing code)
- The `extra` column keeps meaning "requested after finishing an earlier assignment", and still decides whether the tool asks the exit survey. Whether an assignment has a budget comes from `actionId`, through `budgetSeconds()` in `kora-pool.ts`, since a non-action first visit is open-ended too. (agent decision)

## Data

- The estimate is a non-null integer column, `kora_transcript.estimatedSeconds`, set in `checkTranscripts` (`server/src/kora/kora-upload.ts`). It is a column, not part of the converted `content`, so `contentHash` and exports are unchanged and the review tool's `transcriptSchema` is untouched. (agent decision)
- Words are whitespace-separated tokens of each turn's `text`, counted by `estimatedReadSeconds`. The migration backfills with the same rule in SQL instead of importing it, so a later change to the helper can't change what an old migration does. On the 27 local transcripts the SQL and TypeScript estimates agreed on every row. (agent decision)
- `docs/kora/kora_conversations.schema.yaml` gains `estimated_completion_time` by hand: the generator it names isn't in this repository. (agent decision)

## Assignment flow

- The server alone decides when an assignment is full. The tool keeps calling `next` until it returns null, and `next` finishing the assignment is what completes it. A save no longer completes an assignment, since the save can't know whether another transcript fits the remaining budget. (agent decision)
- A budgeted assignment's progress counts done and skipped transcripts alike, as `progress` did before, both for the home screen's remaining minutes and in the tool. (agent decision)
- Stopping releases the pending transcript (status `released`) and then finishes the assignment through `finishAssignment`, which logs the completion. Stopping an action's assignment is refused with 400, and stopping one already finished succeeds without change. (agent decision)

## Review tool and home UI

- `assignment.size` becomes `assignment.budgetSeconds` (null for open-ended), each assigned transcript gains `estimatedSeconds`, and a new optional `stop` option shows "Stop here". The admin preview and the example page pass the transcript's own estimate as the budget, so they show the minutes it takes. (agent decision)
- "Stop here" in the tool sits in the header beside the progress text, on the review, warning and loading screens, once a transcript is reviewed. When the transcript in progress has answers or reactions, it first asks "Stop reviewing?", with "Keep reviewing" as the primary action and "Stop and lose this conversation" beside it. On the home screen it asks every time, since the home can't see the draft. Both follow `agents/skills/ux-guidelines` on destructive actions: say what is lost, offer confirmation, never the default. (agent decision)
- An open-ended assignment shows no progress bar in the tool, since it has no end to measure against. (agent decision)
- The home copy no longer counts conversations up front: "Review conversations", a note on how it works, then "N reviewed" or "N reviewed. About M minutes remaining" once started, and "You reviewed N conversations. Thank you" with "Review more" after one is done. `copy.ts` marks this placeholder copy the project lead will replace. (agent decision)

## Rollout (root AGENTS.md "Breaking changes")

- `estimatedSeconds` is added, backfilled and made non-null in one migration. An admin upload that lands between the migration and the new server deploy fails loudly on the missing column value and can be retried. That beats a nullable column read with a guessed fallback. (agent decision)
- `transcriptsPerAssignment` becomes nullable and is no longer read or written, marked `BACKCOMPAT(kora-transcripts-per-assignment)`. Dropping the column is a later PR, once production runs this code. (agent decision)
- The review and home API shapes change in place (`size` and `total` removed, `budgetSeconds`, `estimatedSeconds` and `remainingMinutes` added) rather than through expand-migrate-contract. The server deploys before the web frontend and admin, so a page loaded before the deploy can't mount the review tool, whose old validation requires `size`, and shows broken progress text until it reloads. That is acceptable only because Kora hasn't launched and no reviews are in progress, as the user stated during review. A later shape change once reviewers are active needs the full sequence. (agent decision)
- Open action assignments made before the deploy are filled by the new rule from then on. Ones already holding more than 15 estimated minutes keep what they hold. (agent decision)

---
user: Alex Dorey
task: Spec a change to how Kora transcripts are imported and assigned. Imports take an optional estimated completion time per transcript, falling back to an estimate at 250 words per minute. Assignment changes from "prioritize completion, time user" to "prioritize completion, based on estimated time to read transcript".
---

# Requirements

## Import

- KORA's conversation file accepts an optional per-record field `estimated_completion_time`: the estimated time to review that transcript, in whole seconds. (user-originated; agent-proposed snake_case and seconds, user-approved)
- When `estimated_completion_time` is present, it must be a positive integer. Any other value rejects that line, so the whole upload fails with the line's problem listed, as other invalid lines do today. (agent-proposed, user-approved)
- When `estimated_completion_time` is absent, the transcript's estimate is computed at 250 words per minute. (user-originated)
- The 250 wpm estimate counts only the words in the conversation's messages, child and AI turns alike. Scenario, child background and reference text don't count. (agent-proposed, user-approved)
- The 250 wpm estimate is `ceil(words / 250 × 60)` seconds, at least 1. (agent-proposed, user-approved)
- Every transcript stores its estimate, the imported value or the computed one. (user-originated)
- Transcripts uploaded before this change are backfilled with the 250 wpm estimate computed from their stored content. (agent-proposed, user-approved)

## Assignment

- Picking still prioritizes completion: the next transcript is the one closest to its review target, as today. (user-originated)
- An assignment started from a Kora review action has a fixed budget of 15 estimated minutes, the same for every batch. (agent-proposed, user-approved)
- An action assignment takes a candidate only if its estimate fits in what's left of the 15-minute budget, skipping candidates that would exceed it in favour of the most-needed one that fits. When none fits, the assignment is full. (agent-proposed, user-approved)
- An action assignment always gets at least one transcript. Its first is the most-needed candidate even when that one's estimate exceeds 15 minutes, and the assignment is full after it. (agent-proposed, user-approved)
- The measured active-time cutoff (an action assignment's task done at 15 minutes of client-reported active time) is removed. Only the estimated budget decides when an action assignment is full. Active time is still recorded. (agent-proposed, user-approved)
- The batch's `transcriptsPerAssignment` setting is removed, from the admin upload form and the API. Only the time budget sizes assignments. (agent-proposed, user-approved)
- Every assignment not started from an action, a reviewer's first visit straight to Kora included, is open-ended, as extra assignments are. (agent-proposed, user-approved)
- An open-ended assignment has no budget. It keeps handing out transcripts, most-needed first, until the reviewer stops or no candidates are left. (user-originated)
- The reviewer ends an open-ended assignment with a "Stop here" button. Stopping completes the assignment and releases its pending transcript, and the reviewer's next request starts a new open-ended assignment. (agent-proposed, user-approved)
- "Stop here" appears in the review tool, after a transcript is saved, and on the home screen's card for the open assignment. (agent-proposed, user-approved)

## Home screen

- An action assignment shows its finished count and its estimated remaining time, as in "2 reviewed. About 5 minutes remaining". (user-originated)
- An action assignment's remaining time is 15 minutes minus the estimates of its finished transcripts, rounded up to whole minutes, and never below 0. (agent-proposed, user-approved)
- Only an open assignment shows a remaining time. A done or closed one shows only its finished count, as in "7 reviewed". (agent-proposed, user-approved)
- An open-ended assignment shows only its finished count, as in "7 reviewed". (agent-proposed, user-approved)

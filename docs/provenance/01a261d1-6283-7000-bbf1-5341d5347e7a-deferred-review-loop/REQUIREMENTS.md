---
user: Alex Dorey
task: Spec moving the review loop off developers' machines and onto a Mac mini that runs it on request
---

# Deferred review loop

The problem: the review loop is slow, and most developers don't have Claude and Codex both set up to run with permissions skipped, which the loop needs. (user-originated)

This is a spec. No skill, script or workflow changes until the user asks for implementation.

## Process

- The review loop no longer runs automatically when a coding agent finishes a branch. (user-originated)
- PRs open as drafts by default. A completed review loop or a manual override takes a PR out of draft. (user-originated)
- The user's Mac mini watches for PRs that ask for a review and runs the loop on them. (user-originated)
- Reviews vary in intensity, so a small change doesn't start a loop that can take an hour. (user-originated)
- Before opening the draft PR, the author's coding agent runs the targeted checks and reads its own diff once, as the `implement` skill requires. It starts no subagents and needs no skipped permissions. `/review-loop` can still be run locally by choice. (agent-proposed, user-approved)

## Asking for a review

- A person asks by adding a label to the PR: `review`, `review-1`, `review-2` or `review-3`. (label trigger agent-proposed, user-approved)
- The label is named `review`, not `review-loop`, and the number is the intensity. (user-originated)
- `review` alone lets the mini choose the level from the diff's size and the paths it touches. A numbered label forces that level. (agent-proposed, user-approved)

## Levels

All agent-proposed, user-approved:

- **Level 1:** one reviewer on the whole PR diff, then one fix pass.
- **Level 2:** a Claude and a Codex reviewer on the whole PR diff. Fixes are re-reviewed, up to 3 rounds.
- **Level 3:** a Claude and a Codex reviewer on every commit, with rounds repeating until one leaves nothing to fix, with no cap.
- When level 1 or 2 reaches its limit with must-fix problems left, the PR stays in draft and the mini lists them and suggests a higher level. When only smaller problems are left, the mini lists them and marks the PR ready.

## What the mini does to a PR

- Fixes land as new commits on top of the branch. The mini doesn't rewrite the author's commits. (agent-proposed, user-approved)
- If the author pushes during a run, the mini rebases its own fix commits onto the author's push and includes the new commits in the next round. If they conflict, it stops and tells the author. (agent-proposed, user-approved)
- When the review is clean and CI passes, the mini marks the PR ready and posts a summary. Anyone can mark a PR ready themselves to skip the loop, and nothing further gates that. (agent-proposed, user-approved)
- The author's agent watches CI on the draft PR and fixes failures. The mini waits for CI to pass before it starts reviewing, and fixes only failures its own commits cause. (agent-proposed, user-approved)

## Questions for the author

- Questions only the author can answer reach them through Slack. (user-originated)
- The mini posts the questions on the PR and mentions the author in Slack with a link. The author's reply on the PR resumes the paused run. (agent-proposed, user-approved)

## The mini

- A small checked-in script, run by launchd, polls GitHub, queues the PRs that ask for a review and starts a fresh agent for each. The agent follows a skill. (agent-proposed, user-approved)
- During the trial the mini uses the user's GitHub account through a token limited to this repository. It moves to a bot identity if the team keeps the process. (agent-proposed, user-approved)

## Mobile review

- Catching mobile bugs by running the app on emulators, which a teammate values in today's reviews, moves to its own skill focused on mobile emulation and screenshots. (user-originated)
- The skill is `mobile-review`. It runs on the mini, drives the iOS Simulator and an Android emulator, looks for bugs and posts screenshots. (agent-proposed, user-approved)
- A `review-mobile` label runs it alone. `review-3` includes it when the PR changes mobile code. Levels 1 and 2 don't run it. (agent-proposed, user-approved)

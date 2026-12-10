---
user: Alex Dorey
task: Build the second PR of the deferred review loop, which stops agents running the loop automatically
---

- Build step 2 of the plan in `01a261d1-6283-7000-bbf1-5341d5347e7a-deferred-review-loop`: add an `open-pr` skill and stop the automatic review loop. (agent-proposed, user-approved)
- That step waits until the mini has finished runs at all three levels, since PRs would otherwise have no reviewer. (agent-proposed, user-approved)
- The review loop doesn't run automatically when a coding agent finishes a branch. (user-originated; restated from 01a261d1-6283-7000-bbf1-5341d5347e7a-deferred-review-loop)
- PRs open as drafts by default, and a review loop or a manual override takes them out. (user-originated; restated from 01a261d1-6283-7000-bbf1-5341d5347e7a-deferred-review-loop)
- Before opening the draft PR, the author's agent runs the targeted checks and reads its own diff once. It starts no subagents. `/review-loop` can still be run locally by choice. (agent-proposed, user-approved; restated from 01a261d1-6283-7000-bbf1-5341d5347e7a-deferred-review-loop)
- The author's agent watches CI on the draft PR and fixes failures. (agent-proposed, user-approved; restated from 01a261d1-6283-7000-bbf1-5341d5347e7a-deferred-review-loop)

---
user: Alex Dorey
task: Correct the review watcher's misleading failure message, the invalid result tier, and the LaunchAgent exit timeout, in one small PR
---

- When a review agent leaves a `result.json` the watcher can't use, the PR comment says the result couldn't be used, not that the agent stopped without a result because of a usage limit or an expired login. (agent-proposed, user-approved)
- `agents/skills/review-loop/watcher-run.md` names the only tiers `remaining` accepts, so an agent doesn't invent one such as `unknown`. (agent-proposed, user-approved)
- The LaunchAgent's `ExitTimeOut` goes back to 60 seconds, the most launchd applies, and the docs stop claiming 180. This supersedes the 180-second exit timeout in `01a2668c-b39a-76f9-8a56-2b986d638167-review-watcher-concurrency/DECISIONS.md`. (agent-proposed, user-approved)

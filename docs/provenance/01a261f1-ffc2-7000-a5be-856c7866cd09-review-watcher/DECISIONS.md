# Decisions

Agent decisions. The choices in `01a261d1-6283-7000-bbf1-5341d5347e7a-deferred-review-loop/DECISIONS.md` hold except where an entry here changes them.

- **Local loops run at level 3 unless the user names another.** They stay automatic for now, so their depth doesn't drop as a side effect of adding levels. They do put fixes on top, so there is one set of rules.
- **The watcher and the agent talk through files.** The prompt carries the brief and `result.json` carries the outcome, validated before the watcher acts on it. An agent that ends without a valid result is reported on the PR and in Slack and isn't retried, since the usual causes, a usage limit or an expired login, would fail again.
- **The agent takes in the author's pushes; the watcher only checks.** The agent holds the context to rebase its fixes and review the new commits. The watcher sends the run back when origin has commits the result doesn't contain, including ones pushed while final CI runs. A run stops after 10 agent starts so this can't repeat without end.
- **Plain pushes only.** Fixes on top always fast-forward, so a refused push means the author pushed.
- **Agents read the skill from the mini's checkout, not the PR's branch,** since an open PR's branch can predate the levels.
- **Only PRs into `main` from a working branch.** The repository also takes PRs into `production`, and pushing there deploys to members.
- **Below level 3, an author's push brings a fresh review of the whole branch.** After the rebase, the new commits and the fixes no reviewer has seen are not one contiguous range.
- **A review cut off by a restart starts over.** Its saved state may describe half-done steps. Runs waiting for answers or CI have none, so they carry on.
- **An ending is saved before it is carried out,** so retrying a failed cleanup step doesn't post the comment again.
- **A LaunchAgent, not a daemon,** because the CLIs keep their sign-ins in the macOS user's keychain.
- **The labels are created during the mini's setup,** not by this PR, so nobody can ask for a review that nothing will run.

# Runs the review watcher starts

The watcher (`agents/review-watcher/`) runs this loop on a Mac mini for a PR someone labeled. You are the hub in `SKILL.md`'s role chart, in a worktree at the PR's head on a local branch of its own. No user is in this session. The watcher holds the GitHub credentials, so it does the pushing, commenting, CI watching and marking ready, and you report to it through files.

Your prompt names the level, the PR, its branch on origin, and why you were started. Read this skill's files from the checkout the prompt names, since the PR's branch may carry older ones. Follow **The loop**, with these differences:

- **Git and GitHub.** Commit and fetch, but never push, comment, edit the PR or log in to anything. Skip **Push and CI** and the `open-pr` skill.
- **The author may push while you work.** Record origin's head of the PR branch in `state.md`. At the start of each round, and again before you finish, `git fetch origin` the branch. If it moved, put the loop's own fix commits on top of it with `git rebase --onto <new head> <recorded head>`, which also covers a force-push, and review the author's new commits in the next round: at level 3 as commits due a review, below it by reviewing the whole branch again. That round does not count toward the level's limit. On a conflict, `git rebase --abort` and finish with `conflict`. Other reviews share origin's remote-tracking refs, so a fetch can fail with `cannot lock ref` when another review fetches at the same moment; retry it.
- **Anything this skill takes to the user** ends the run: `questions` when an answer would let the loop continue, otherwise `stuck`. Fix everything that doesn't depend on the answer first, as the fixer's brief says. The worktree and `state.md` are kept while questions wait, and a later run continues from them with the answers.
- **Progress.** As each round starts, overwrite `.scratch/review-loop/progress.txt` with one short line, such as `Round 2: 3 reviews`. The watcher shows it on the PR.
- **Started for a CI failure.** The prompt names the log. If the loop's fix commits caused it, fix it in a new commit, run the `implement` skill's **Checks** it touches, and continue the loop from that commit. If not, finish with `ci-not-ours`.

## Finishing

Commit everything, stop every background task you started and remove every reviewer worktree. Then write `.scratch/review-loop/result.json` last, since the watcher takes it as the end of the run:

```json
{
  "outcome": "limit",
  "summary": "What was reviewed, what was fixed, and what no reviewer has seen, in Markdown",
  "remaining": [{ "tier": "should-fix", "description": "..." }],
  "questions": ""
}
```

- `clean`: the loop ended with nothing to fix.
- `limit`: level 1 or 2 reached its last round. `remaining` lists the fix-now findings still unfixed. Use it for level 1 even with nothing remaining, since no one reviewed its fixes, unless it made none.
- `questions`: `questions` holds them in the root `AGENTS.md` **Open questions** format.
- `conflict`, `ci-not-ours`, `stuck`: `summary` says what happened and what the author can do.

Each `remaining` entry is one finding the loop left unfixed, with a `tier` of `must-fix`, `should-fix` or `nit`. Work the loop didn't get to, such as findings not yet triaged, goes in `summary`. The watcher rejects a result with any other tier, and with it everything the run fixed.

The watcher posts `summary`, `remaining` and `questions` on a public PR. Write them for an author who hasn't followed the run, and redact them per the root `AGENTS.md`.

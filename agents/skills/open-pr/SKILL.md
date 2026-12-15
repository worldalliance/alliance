---
name: open-pr
description: Read once a branch's work is done and its checks pass, before pushing it or opening its PR, and when that PR's CI fails. Opens the PR as a draft and gets its CI passing.
---

# Open a PR

Get the branch onto GitHub as a draft PR with passing CI, ready for someone to ask for a review. The review itself is a separate step a person chooses: the review loop is slow and needs Claude and Codex running with permissions skipped, so a Mac mini runs it on PRs that get a label, and a small change may not need it.

Skip this skill when `REVIEW_LOOP_ROLE` is set: another agent spawned you, so hand back to it. Skip it too when the user asked to leave the change uncommitted or unpushed.

The root `AGENTS.md` rule to ask before git writes does not apply to this skill's commits, rebases and pushes, the PR and PR edits, apart from what **Push** and **`main` moved on** say to ask.

## Before pushing

The `implement` skill's **Verify before handoff** comes first: the targeted checks, and one read of your whole diff. Don't start reviewers or run the review loop unless the user asks.

Commit your work on a branch of your own, creating one if you are on `main`, and ask the user about uncommitted changes that aren't yours.

## Push

An instruction from the user that asked for a PR or a push, at any point in the task, approves every push, the PR and every PR edit this skill makes. When no instruction covered either, list the commits for the user and ask once, before the first push; their approval covers the same, and if they decline, stop with the commits on the branch. A user who asked for no PR gets none: stop after an approved push.

`git push -u origin HEAD`, on the task's own PR branch only. A review may have added fix commits to the branch on origin, so on a later push `git fetch origin` first and rebase your unpushed commits onto them. A conflict there, or commits on origin that neither you nor a review made, goes to the user.

On the first push, `gh pr create --draft` with a description written from the commits. Before writing or editing a PR description that names a Linear issue, read `agents/skills/linear/SKILL.md`. Later, `gh pr edit` the description only where the branch's changes since the last push made it wrong.

## CI

```bash
sleep 60; gh pr checks --watch --interval 60
```

One blocking wait, in the background with your harness's longest time limit; run it again if the limit stops it. The sleep lets `gh pr create`'s `pull_request` workflows register, since the watch exits 0 once the checks it can see have finished, and a check the push started can finish first.

Exit 0 covers only checks that ran to an end: gh counts a cancelled check as neither failed nor pending, and GitHub starts no `pull_request` workflow on a conflicted PR. On a PR with no checks the watch and every `gh pr checks` fail with `no checks reported`. So whatever the watch's exit, start with `gh pr view --json state,mergeable`, which needs no checks:

- `MERGED`: done. `CLOSED`: tell the user and stop. `CONFLICTING`: **`main` moved on**. `UNKNOWN`: read it again in a minute.
- Open and `MERGEABLE` after `no checks reported`: run the wait again; a second time goes to the user.
- Open and `MERGEABLE` otherwise: `gh pr checks --json name,bucket,link --jq '.[] | select(.bucket | IN("fail", "cancel", "pending"))'` lists failed, cancelled and pending checks with the run id in each link. None listed: CI passed. Any `fail` is a failure, below. Any `pending` means the watch stopped early: run the wait again. Otherwise `gh run rerun <run-id>` each cancelled run once and watch again; a check cancelled twice, or with no run to rerun, goes to the user.

On a failure, `gh run view <run-id> --log-failed > .scratch/ci-failure-<run-id>.log` keeps the log; read its tail. A failure the branch caused: fix it in a new commit, run the `implement` skill's **Checks** it touches, push, and watch again. A failure from changes on `main`: **`main` moved on**. Anything else, a runner outage or a missing secret, goes to the user.

## `main` moved on

Tell the user what conflicts or fails and ask whether to update the branch. If they decline, stop; the PR stays as it is. If they agree, `git fetch origin && git rebase origin/main`, resolving conflicts. Rebase rather than merge, since a level 3 review can't review a merge commit. Rerun the checks the conflicts touched, push with `git push --force-with-lease --force-if-includes origin HEAD`, the one case that needs force, then watch **CI** again.

## Hand off

Once CI passes, leave the PR a draft and give the user its link and their two choices:

- **Ask for a review** by adding a label. `review` lets the Mac mini choose the depth, and `review-1`, `review-2` or `review-3` sets it, from a quick pass to a review of every commit. The mini pushes its fixes to the branch and marks the PR ready. `agents/review-watcher/README.md` has the details.
- **Skip it** by marking the PR ready for review themselves.

Someone with Claude and Codex set up to run with permissions skipped can also run `/review-loop` on the branch here, instead of waiting for the mini.

Say which level `review` would pick and why, from the rules in `agents/review-watcher/level.ts`, so they can judge. Add a label or mark the PR ready only when the user asks.

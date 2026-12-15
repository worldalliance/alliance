---
name: review-loop
description: Review the current branch in rounds of reviewers and fixers, at level 1, 2 or 3.
disable-model-invocation: true
---

# Review loop

Runs only when someone asks: the user, here, or a review label on a PR, which the review watcher (`agents/review-watcher/`) picks up on a Mac mini. Skip it when `REVIEW_LOOP_ROLE` is set: another agent spawned you, so hand back to it, since the loop needs the user to answer questions.

Done means the branch is reviewed to its level and, unless the user wants it left unpushed, its PR's CI passed and the PR is marked ready for review. The root `AGENTS.md` rule to ask before git writes does not apply to this skill's commits, worktrees and rebases; `(root)/agents/skills/open-pr/SKILL.md` says when a push needs asking.

When the review watcher started you, which its prompt says, read `(root)/agents/skills/review-loop/watcher-run.md` first: it replaces the parts of this skill that need a user or GitHub.

Work from the repo root of the main checkout or of a worktree `scripts/new-worktree.sh` created, since it refuses to create a worktree from any other. Arriving to continue a loop whose `.scratch/review-loop/<branch>/state.md` exists, continue from it and the ledger. If it lists a review, fixer or check as running, first go to the user with their log paths, since a session that ended without a pause can leave them, and processes they started, running with nothing that reliably shows it, and wait until the user says they have stopped. Then, whatever it lists, `git rebase --abort` if a rebase is in progress, rerun each listed check, and handle each listed review or fixer with no `.exit` file as that step's failed run, not counting toward a second failure.

## Levels

The level sets who reviews what, and when the loop stops:

| Level | Each round's reviews                                                               | Stops                                                  |
| ----- | ---------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 1     | One reviewer, Claude where it is set up, on the whole branch                       | After one round, its fixes checked but not reviewed    |
| 2     | Claude and Codex on the whole branch, then on the fix commits since the last round | When a round has no fix-now findings, or after round 3 |
| 3     | Claude and Codex on each commit due a review                                       | When nothing is due, with no cap                       |

Run level 3 unless the user or the watcher names another. Level 1 exists for speed on small changes. Levels 1 and 2 can miss what later rounds would find, so when one stops at its limit, say which fixes no reviewer has seen and which fix-now findings remain, and suggest a higher level if any of those is a must-fix.

The sections after the two charts hold the rules.

```mermaid
flowchart TD
  commit["Commit on a branch"] --> review["Review: reviewers in parallel"]
  review -->|failed review: rerun| review
  review -->|findings| fix["Fix: fresh fixer"]
  review -->|no findings| due{"Anything due?"}
  fix -->|failed fixer or failing check: fresh fixer| fix
  fix --> questions{"Fixer asked questions?"}
  questions -->|yes| ask["Questions: ask the user"]
  ask -->|answers| fix
  questions -->|no| due
  due -->|yes, next round| review
  due -->|no, or level limit| push["Push and watch CI, per open-pr"]
  push -->|passed| ready["Mark the PR ready for review"]
  push -->|passed, must-fix left| stays(["Stop: PR stays a draft"])
  push -->|the branch caused a failure: fix in a new commit| review
  push -->|rebased onto main| review
  push -->|declined, or anything else| user(["Stop: go to the user"])
  ready --> finished(["Done"])
  review -->|second failed review| user
  fix -->|second fixer failure or second failing check| user
```

The process chart shows where you are; the role chart shows who you are and what you owe whom.

```mermaid
flowchart LR
  user(["User"])
  hub["Coding agent: the hub, follows this skill"]
  reviewers["Reviewers: Claude and Codex, whichever are set up, on a commit or the branch per the level"]
  fixer["Fixer: fresh each round"]
  linear[("Linear")]
  ci[("GitHub CI")]
  hub -->|"a line per round, questions"| user
  user -->|"answers"| hub
  hub -->|"worktree at the tip, what to review"| reviewers
  reviewers -->|"findings file, exit code"| hub
  hub -->|"base, tip, findings directory, ledger, the user's answers"| fixer
  fixer -->|"report: new commits, classifications, questions"| hub
  fixer -->|"follow-up issues"| linear
  hub -->|"push and PR"| ci
  ci -->|"pass or fail"| hub
```

## The loop

Commit your work on a branch of your own, creating one if you are on `main`; ask the user about uncommitted changes that aren't yours; `git fetch origin`. The base is `git merge-base origin/main HEAD`, before and after a push. Fixes land as new commits on top, never by rewriting the branch's commits, so an author who keeps working only has to pull, and a push can't overwrite theirs. PRs are squash-merged, so the extra commits never reach `main`. Before a level 3 review, go to the user, as for a rejected push, when `<base>..HEAD` holds a merge commit, which `/review-base` can't review; levels 1 and 2 review the diff, so they can run. A round is:

1. **Review.** Each review the level calls for gets its own reviewer at the round's tip, in a reviewer worktree the loop keeps until its last round: `scripts/new-worktree.sh <name> --from <tip>` from this checkout whenever a reviewer needs one and none is free, with a short name no worktree or branch uses. Before each later review in the worktree at `<dir>`, the path the script printed, bring it to the tip and clear what its last reviewer left, keeping its dependencies and local config: `git -C <dir> checkout -q -f -B <name> <tip> && git -C <dir> clean -ffdxq -e /node_modules -e '.env*' -e .worktree && (cd <dir> && bun install)`. Then in that worktree `mkdir -p .scratch` and run the reviewer per `agents/skills/subagents/SKILL.md`, `claude -p` for Claude and `codex exec` for Codex, each in a worktree of its own, with one of the prompts under **Reviewer prompts**. Where only one of the two CLIs is set up, only its reviewer runs, per that skill's **When a CLI isn't set up**. Run at most four reviewers at a time in the background, starting the next as one finishes, and wait for all of them. A review passed when its CLI, `claude` or `codex`, exited 0 and its `.scratch/review/<sha>.json` names the commit its prompt gave with a filled-in summary, which the reviewer writes last. Any other outcome is a failed review. Copy a passing file into `.scratch/review-loop/<branch>/round-<n>/`, as `<sha>.json` from Claude and `<sha>.codex.json` from Codex, and a failed run's `.scratch/<name>.err` and `.scratch/<name>.jsonl` there too, then `scripts/rm-worktree.sh <name>` when the review failed, which may leave worktrees or a half-changed database behind, or ran at a tip where `git rev-list -1 <base>..<tip> -- server/migrations 'server/*.entity.ts'` prints a commit, since its reviewer may have migrated the development database. Rerun a failed review, a Codex run stopped by its usage limit included; a failed review never counts as clean, and a second failure of the same review goes to the user with those logs.
2. **Fix.** Skip when every review's `findings` is empty. Fill in every `{{...}}` of `agents/skills/review-loop/fixer-prompt.md`, with `{{LEDGER}}` the one path `.scratch/review-loop/<branch>/ledger.md` every round, and run a fresh fixer with it per `agents/skills/subagents/SKILL.md`, never `--resume`. Leave the checkout alone while it runs, since it commits to the branch. Its final message says which commits it added, which earlier commits need another review, which checks it could not get to pass, which follow-ups it could not file, and its questions. A follow-up it could not file goes to the user with the reason, except a cut's, which you file yourself, recording its ID on the cut's ledger line, retrying at the start of each later round and before the push until it is filed. Tell the user nothing about cuts or other changes to a subject they made conditional or said "I don't care" about. If it exited nonzero or wrote no result, run `git rebase --abort` when a rebase is in progress, confirm the branch is checked out, and run a fresh fixer on the same round; a second failure in a row goes to the user with its `.err` and the end of its `.jsonl`. If it reported a failing check, brief another fixer on the same round with it as `{{FAILED_CHECKS}}`; a check the second can't get to pass goes to the user, and the round stays unfinished until it passes.
3. **Questions.** Relay its questions to the user in the **Open questions** format of the root `AGENTS.md`. They may answer, find someone who can, or say they don't know or don't care; each is an answer. Then brief another fixer on the same round with the answers, so it fixes what waited on them. The next round starts once every question has an answer.

### Reviewer prompts

A level 3 reviewer gets one commit. Claude's prompt starts ``/review-base base is `git show --stat <sha>` `` and Codex's ``Read agents/skills/review-base/SKILL.md and follow it. The base is `git show --stat <sha>` ``.

A level 1 or 2 reviewer gets a range: `<base>..<tip>` in round 1, and the commits added since the last round's tip afterwards. Both CLIs' prompts start ``Read agents/skills/review/SKILL.md and review `git diff <from>..<tip>` as one change. Report findings as JSON conforming to agents/skills/review-base/findings.schema.json in .scratch/review/<tip>.json, with <tip> as `base`. Create the file with an empty summary before you start, without reading a previous one, and write the summary last.`` In a later round add that the range fixes findings on `git diff <base>..<tip>`, to read for context.

Every prompt ends:

> Fixes on this branch land as later commits and the PR is squash-merged. Judge the code as it stands at the branch tip: a problem a later commit already fixes is not a finding, nor is a commit holding several purposes or failing checks on its own. Run checks at the tip. You are in a reviewer worktree the review loop gave you; remove each worktree you create before your final output.

### What is due at level 3

In a branch's first round every commit; afterwards every commit with no review yet, every commit whose last review from any of its reviewers had a fix-now finding, the commits the fixer named, and every commit whose diff a rebase changed (`git patch-id --verbatim` on `git show --no-color <sha>` tells a changed diff from a merely moved one). A commit is clean when the last review from each of its reviewers passed with no fix-now findings, so findings that became follow-ups, drops or judgement calls don't keep it under review. A re-review is a full review of the commit, not one narrowed to what changed, because later rounds often find problems that were there all along.

### Rounds

Repeat rounds until the level's stopping point, with no question unanswered and no check failing. Start each round as soon as the last ends: asking whether to go on, or ending your turn on a progress report, leaves the branch waiting on the user. Do give a line as each round starts, in the same reply as the round's first tool call so your turn goes on: its number, how many reviews it runs, and the fix-now count in the last round's ledger section, 0 where there is none. Re-entering the loop after a push continues its round numbers and keeps its earlier reviews.

Long loops outlast your context, so keep the loop's state in `.scratch/review-loop/<branch>/state.md`, redacted per root `AGENTS.md` and rewritten whenever anything it records changes, and before each run it lists starts: the level; the section of this skill the loop is in; the round, base, tip and each earlier round's tip; at level 3 each commit's subject with the patch-id its last reviews saw and each reviewer's outcome; the reviews due that haven't started; reviews, fixers and checks running or failed, with their log paths and, for a check, its command; the reviewer worktrees; every question asked with the user's answer or that it awaits one; and the user's instructions for this loop. A request to pause or hand off stops any CI watch at once, starts nothing new and waits for what is running to finish, so the state never describes a half-done step, and keeps the reviewer worktrees for the session that continues; your reply names them and says that `scripts/rm-worktree.sh <name>` removes each if none continues. Whenever the loop otherwise stops, `scripts/rm-worktree.sh` each reviewer worktree.

## Push and CI

Push, open the PR if there is none, and get CI passing per `(root)/agents/skills/open-pr/SKILL.md`, with these additions:

- A commit that fixes a CI failure, and what a rebase onto `main` changed, conflict resolutions included, goes through **The loop** before it is pushed: at level 3 each new or changed commit, below it the new commits, or the whole branch after a rebase.
- The PR description says what a level 1 or 2 loop left unreviewed or unfixed.
- Once CI passes, `gh pr ready` in place of that skill's **Hand off**, unless a must-fix finding is still unfixed. Then leave the PR a draft and tell the user what remains.

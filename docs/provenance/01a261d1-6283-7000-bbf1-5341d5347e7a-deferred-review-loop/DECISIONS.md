# Decisions

Agent decisions unless marked. None were put to the user.

## Superseded requirements

This spec changes requirements Charles Lien set in earlier tasks, so he should see it before implementation.

- `01a18e9e-a7d2-7000-a3e4-aeaf86a67297-automatic-review-loop`: running the loop without being asked; rewriting commits to fold fixes in; one reviewer per commit and no round cap, which now hold only at level 3; fixing every fix-now finding before any push, since the draft is pushed before review; every code change getting a further review, which level 1 doesn't do; a prose-only loop, since the watcher is a script.
- `01a1d21a-5ffb-71c2-8655-1b10986ee1e4-review-loop-time`: keeping what reviewers review as it is. Its measurements say a three-round cap would have missed 53 later must-fix findings, in a sample dominated by three very large branches. Levels 1 and 2 accept that risk; sending large and risky PRs to level 3 limits it.

`01a1c1d8-1610-7000-846d-be49bbb73c07-review-loop-draft-pr` still holds: a PR is a draft until it is ready to merge.

## Choosing a level for `review`

First match wins:

1. Level 3: the PR touches `server/migrations/`, `*.entity.ts`, `server/src/auth/`, `.github/workflows/`, `.github/actions/`, `deploy/` or `terraform/`, or changes more than 1,000 lines.
2. Level 1: it changes only Markdown, or at most 100 lines.
3. Level 2: everything else.

Line counts leave out provenance, lockfiles, generated files, snapshots, images and migrations. `EVIDENCE.md` **Pull request sizes** shows this splits recent PRs into rough thirds. The thresholds are a starting point to tune against run times. The watcher script applies them, so the choice costs no tokens and is the same every time, and the mini states the level and the reason on the PR.

If a PR carries several review labels, the highest number wins.

## Reviewing when fixes land on top

- Reviewers judge the branch tip: a problem a later commit already fixes is not a finding.
- `split` findings are dropped. Only squash merging is enabled and the mini can't rewrite the author's commits. Each fix commit still has one purpose.
- Level 2's later rounds review the fix commits, with the whole diff as context.
- Level 3 re-reviews each commit until a review of it has no fix-now findings, plus each new fix commit. Most later findings in the timing evidence cite text an earlier round had already seen, so reviewing only the fixes would lose them.
- Level 1's reviewer is Claude, or Codex where Claude isn't set up. Its fixes get checks but no second review, and the summary says so.
- Finding classes stay as they are. "Must-fix" at a level's limit is the fixer's judgement on the `review` skill's tiers, since the two reviewers rate severity differently.
- The fixer runs checks once on the finished tip instead of on every commit it changed. Checks took 58% of measured fixer time, and the author's commits no longer change.
- A local `/review-loop` takes the same optional level and also puts fixes on top, so there is one set of rules. Its questions go to the user in the session.

## Skills

- `review-loop` gets `disable-model-invocation: true`, so it runs only when a person or the watcher calls it. It keeps the loop and gains the levels.
- A new `open-pr` skill takes over `review-loop`'s **Push and open the PR**, **CI** and **`main` moved on** sections, for author's agents and the mini alike. It opens the PR as a draft, watches CI, leaves the PR in draft, and tells the author which labels exist.
- Root `AGENTS.md` and `implement` point to `open-pr` where they now require `review-loop`. `subagents`, `handoff`, `consult` and `review-base` get matching wording.
- `mobile-review` reuses the journey selection, before and after captures and comment format of `.github/pr-screenshots/prompt.md`, and adds bug hunting and iOS. Findings from a `review-3` run go to the fixer. A run from `review-mobile` alone only reports.
- The `screenshots` workflow stays until `mobile-review` has proven itself, then is a candidate for removal.

## The watcher

- It accepts a label only if whoever added it has write access, and never runs on a PR from a fork, as `pr-screenshots.yaml` does. Answers count only from the PR's author or someone with write access. Agents run with permissions skipped, so PR text must never come from a stranger.
- The script holds the GitHub and Slack credentials and does the pushing, commenting and marking ready. Agents aren't given either. They run as the same macOS user and could read the file that holds them, so this guards against an agent's mistake, not a determined one; keeping the token limited to this repository bounds the rest. The script pushes only to the PR's own branch, never with force.
- The mini runs under its own macOS user that holds no other credentials, since it uses the user's account during the trial.
- It runs one PR at a time, oldest request first. A paused PR gives up its place. Timing evidence shows machine overload makes tests fail.
- A label stays on while its run is queued, running or paused, and is removed when the run ends, so a restart can pick up unfinished work. Adding it again asks for another run.
- One PR comment, edited in place, shows the state: queued, waiting for CI, round, paused on questions, or finished.
- Every comment the mini writes carries a hidden marker. It posts from the user's account, so without one it could read its own comment as an answer.
- A failed login, usage limit or crash is reported on the PR and in Slack, never left silent. The mini stays awake while the watcher runs.
- Marking a PR ready by hand doesn't stop a run in progress; removing the label does.

## Order of work

Each step is its own PR with its own provenance directory.

1. Add the levels and fixes on top to `review-loop`, and add the watcher. Local agents keep running the loop automatically. Try it on a few real PRs.
2. Once the mini has finished runs at all three levels, add `open-pr` and stop the automatic loop. Doing this first would leave PRs with no reviewer.
3. Add `mobile-review` and its label.
4. If the team keeps the process, move to a bot identity.

After about 20 runs, compare time per level, findings at each level's limit, and bugs that reached `main`, then adjust the sizing rules.

## Suggested improvements

Proposals the user hasn't approved:

- Turn off the per-push CI review for PR branches once the mini is trusted. Level 1 covers the same ground and also fixes what it finds.
- Reuse a check's result when the tip hasn't changed between a fixer and a reviewer. Checks dominate fixer time and are a large share of reviewer time.
- Record how often PRs leave draft without a review, if skipping becomes a concern. The user declined to add this now.

## Unknown when the spec was written

- Whether a fine-grained token can do everything the watcher needs, marking a PR ready included.
- Which Slack channel the mentions go to, and whether the mini gets its own webhook.
- Whether the mini has the memory and disk to run an iOS Simulator, an Android emulator and the local servers together.

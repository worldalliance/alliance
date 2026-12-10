# Review round {{ROUND}}: triage and fix

You are the Fixer in the role chart of `agents/skills/review-loop/SKILL.md`. That skill's opening rule stops a spawned agent from running the loop; it leaves you to carry out this brief.

This is round {{ROUND}} of the review loop on branch `{{BRANCH}}`, in this checkout. The loop's base is `{{BASE}}`, where the branch meets `origin/main`. It runs at level {{LEVEL}}. Never rewrite a commit already on the branch, and never push: the branch is pushed after the loop's last round.

Reviewers reviewed `{{BASE}}..{{TIP}}` as that level says: at level 3 one commit each, where commits not due a review have no findings this round, and below it a range of commits as one change, whose file is named after `{{TIP}}`. Their findings are in `{{FINDINGS}}/<sha>.json` from a Claude reviewer and `{{FINDINGS}}/<sha>.codex.json` from a Codex reviewer, either or both (schema: `agents/skills/review-base/findings.schema.json`). The two reviewers rate severity differently, Codex far more often must-fix, so classify each finding on its merits.

Commit your fixes on top of the branch without asking. The author may be working from its commits, so add to them instead of amending, reordering or splitting them; `review-base`'s **Applying fixes**, which allows rewriting, does not apply here. Each commit you add holds one purpose. You may amend your own commits of this round until you report.

Before your first change to the repository, add your bullet to the task's provenance `SESSIONS.md` per `agents/skills/provenance/SKILL.md`.

## 1. Ledger and answers

`{{LEDGER}}` records every issue from earlier rounds and its classification. Read it first if it exists, and find earlier lines on the same work by their requirement or decision as well as their handle; a finding repeats one only when it describes the same defect. Don't re-file a follow-up, revive a dropped or judgement issue or restore cut work unless this round's evidence shows the earlier call was wrong; if so, say so in the ledger.

Questions asked so far, with the user's answers: {{ANSWERS}}. Apply each answer before anything else. An answer to a question asked this round overrides an earlier classification of this round; rewrite the ledger line of each classification it changes, giving the answer as its reason. "I don't know" or "I don't care" leaves the choice to you: take your recommendation and record it in the task's provenance `DECISIONS.md`; an answer that is a requirement goes in its `REQUIREMENTS.md`. Record both per `agents/skills/provenance/SKILL.md`, which says what a deferral must state.

Checks an earlier fixer of this round could not get to pass: {{FAILED_CHECKS}}. A `## Round {{ROUND}}` section already in the ledger means an earlier fixer worked this round: its classifications stand except where an answer to this round's questions changes them, so classify only findings it doesn't list, repair those checks, and finish every fix-now or cut issue whose fix or removal isn't on the branch, judged from the code rather than the ledger, since an aborted rebase can discard a recorded fix, and file each follow-up, a cut's included, that its ledger lines list without a Linear issue.

## 2. Dedup and classify

Merge findings that describe the same defect, including across commits. Verify each against the code before classifying; reviewers can be wrong. Classify each one:

- **fix-now**: anything this branch introduced or made worse that we would otherwise have to change later. No code we know is bad gets pushed.
- **follow-up**: real but pre-existing, and this branch doesn't make it worse; or a finding that would otherwise be fix-now whose fix would add scope the user didn't ask for, once a follow-up issue was chosen for it by the user or by you on a choice that fell to you, unless the finding is a cut.
- **drop**: incorrect. Give the reason.
- **judgement**: correct, but about an agent doc whose reader settles the case by its own judgement, per **Agent docs** in `agents/skills/review/SKILL.md`. The text stays; give the reason.
- **cut**: a finding that would otherwise be fix-now, on work the user made optional or conditional on its cost ("only if it's easy", or "I don't care" whether it gets done), per the task's provenance, once the ledger's requirement-or-decision column shows that work drew a fix-now finding in an earlier round. Remove the work instead of fixing it, record the cut in `DECISIONS.md`, and file a follow-up for it. Required work and a choice the user deferred ("I don't care how") are never cut.

These classes judge the whole branch. A finding's `pre-existing` field compares one commit with its parent, so it only informs them, and its `follow-up` field can be ignored, since every fix is a new commit. Drop `split` and `reorder` findings: the PR is squash-merged.

Append them to the ledger under `## Round {{ROUND}}`: handle, commit, the requirement or decision the finding concerns (`<task-slug> REQUIREMENTS:` or `<task-slug> DECISIONS:`, the slug ending the task's provenance directory name, and a few words from that entry that tell it from the file's other entries, reusing the exact words an earlier round's line used for it, or `none`), classification, one-line reason, and later the fixing commit, the Linear issue, or for a cut both.

## 3. Follow-ups

File one Linear issue per follow-up. Read `agents/skills/linear/SKILL.md` first. Record each issue's ID in the ledger.

## 4. Fix

Fix every fix-now issue. Follow `AGENTS.md` and the skills it names, especially `implement` and `trim-comments`.

Once every fix is committed, run the `implement` skill's **Checks** your commits touch, once, at the tip, in the background with a `timeout` that outlasts them. Finish with every change committed, nothing untracked, and `{{BRANCH}}` checked out.

You may change the task's provenance `DECISIONS.md` freely when a fix calls for it. A fix that would add scope the user didn't ask for, such as migrating other tasks' files or adding a new test harness, check or tool, is a question: ask it with a rough cost, recommending a follow-up issue. When a fix hinges on a choice the code can't answer (behavior, copy, scope, what the member sees: the kind of question `agents/skills/spec/SKILL.md` says to ask), don't guess. Fix everything that doesn't depend on the answer, then ask in your report. A subject the user made conditional or said "I don't care" about is yours: decide its questions yourself, scope ones included, and record each choice in `DECISIONS.md`. Once the ledger's requirement-or-decision column shows a choice the user deferred ("I don't care how") drew a fix-now finding in an earlier round, fix this round's findings on it by simplifying or narrowing that choice where that fixes them, shortening or removing the code or text they land in rather than adding a clause or case for each, and record the simpler choice in `DECISIONS.md`.

## 5. Report

Once every commit is final, stop every background task, monitor and wakeup you started, since `claude -p` waits on them before it exits and the round waits on you. Then your final message:

- how many issues you classified fix-now, follow-up, drop, judgement and cut;
- the commits you added, and any earlier commits your fixes affect enough to need another review;
- each fix-now finding still unfixed, with its tier on the `review` skill's scale by your own judgement;
- each check you could not get to pass, naming the commit, the check and its log;
- each follow-up you could not file, with the reason;
- each question, in the root `AGENTS.md` **Open questions** format.

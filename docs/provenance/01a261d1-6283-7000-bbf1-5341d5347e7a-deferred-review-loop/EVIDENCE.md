# Evidence

## Pull request sizes

Method, 2026-12-10: the latest 100 merged PRs of `worldalliance/alliance` from `gh pr list --state merged`, counting added plus deleted lines. The counts leave out `docs/provenance/`, `bun.lock`, `*.gen.ts`, snapshots and PNGs.

- Lines changed: p25 46, median 242, p75 1,058, p90 2,183.
- 36 PRs changed 100 lines or fewer, and 75 changed 1,000 or fewer.
- 10 touched a migration or an entity, and 29 touched `apps/mobile/`.
- The sizing rules this spec proposes (level 3 for a risky path or over 1,000 lines, level 1 for docs only or at most 100 lines, level 2 otherwise) were applied to the same 100 PRs, also leaving out migration files from the line count. They gave 33 at level 1, 35 at level 2 and 32 at level 3. Risky paths were `server/migrations/`, `*.entity.ts`, `server/src/auth/`, `.github/workflows/`, `.github/actions/` and `deploy/`. `terraform/` was not in the tested list.

## Repository settings

Read through the GitHub API, 2026-12-10.

- Only squash merging is enabled, so a branch's commits never reach `main` individually.
- The only rule found on `main` is linear history. It requires no status checks and no approving review, so draft status is a convention rather than a gate.
- The repository is public.

## Existing automation

Read from the repository, 2026-12-10, at the branch's base.

- `.github/workflows/code-review.yaml` runs a Claude and a Codex review on pushes to every branch but `production` and `auto-fix/**`.
- `.github/workflows/pr-screenshots.yaml` runs when the `screenshots` label is added. It requires write access from whoever labeled, skips PRs from forks, boots an Android emulator and has an agent post before and after captures. No skill mentions it.
- `.github/actions/slack-mention/lookup.sh` maps GitHub logins to Slack users, and `.github/scripts/slack.sh` posts to a webhook. Nothing in the files read receives Slack replies.
- `agents/skills/playwright/MOBILE.md` drives the mobile app through react-native-web, not an emulator.

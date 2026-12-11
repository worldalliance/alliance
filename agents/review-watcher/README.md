# Review watcher

Runs the review loop (`agents/skills/review-loop/`) on a Mac mini for PRs that ask for it, so nobody needs Claude and Codex running with permissions skipped on their own machine.

## Asking for a review

Add a label to a PR into `main`. You need write access, and the branch must be in this repository.

| Label      | Review                                                                             |
| ---------- | ---------------------------------------------------------------------------------- |
| `review-1` | One reviewer on the whole PR, one round of fixes                                   |
| `review-2` | Claude and Codex on the whole PR, up to 3 rounds                                   |
| `review-3` | Claude and Codex on every commit, until a round finds nothing to fix               |
| `review`   | The watcher picks one of these from the PR's size and what it changes (`level.ts`) |

The review starts once CI passes. Up to three reviews run at once (`MAX_RUNNING_AGENTS` in `watcher.ts`), and the rest wait, oldest request first. Fixes arrive as new commits on your branch, so pull before you carry on. You can keep pushing while it runs. One comment on the PR shows where it stands.

- **Questions** arrive as a PR comment, with a Slack mention. Reply in a comment on the PR, not in Slack or an inline review thread.
- **When it finishes** clean and CI passes, the PR is marked ready for review. If must-fix problems remain, it stays a draft and the comment lists them.
- **To stop it**, remove the label. **To run it again**, add one. Marking the PR ready yourself doesn't stop it.

## Security

Review agents run with permissions skipped, on code from the PR. The watcher only takes PRs from branches in this repository, and only labels and answers from people with write access.

It keeps the GitHub token to itself: agents get neither the token nor a `gh` login, and it does every push and comment, without force and never to `main` or `production`. This guards against an agent's mistake, not a determined one, since agents run as the same macOS user and could read the config file. So give the watcher a macOS user of its own that holds nothing else, and keep the token limited to this repository.

## Set up the mini

Create a macOS user for the watcher, log in as it, and turn on automatic login, since the CLIs keep their sign-ins in that user's keychain.

1. Clone the repository over HTTPS and set it up for development as the root `README.md` says, database included. `scripts/new-worktree.sh` copies that database for each review.
2. Set `git config --global user.name` and `user.email`, which the fix commits carry.
3. Sign in to `claude` and `codex`. Leave `gh` installed but signed out.
4. Either sign in to AWS as `docs/local-secrets.md` says, or put `ALLIANCE_AGENT_CHATS=off` in the macOS user's Claude settings under `env`. Without AWS, transcripts aren't stored and the loop lists follow-ups instead of filing them in Linear.
5. Create a fine-grained GitHub token for `worldalliance/alliance` alone, with read and write on Contents, Issues and Pull requests, and read on Actions. Add write on Workflows if reviews should be able to fix workflow files.
6. Create a Slack incoming webhook for the channel questions go to.
7. Save both in `~/.alliance-review-watcher/config.json`, then `chmod 600` it. The watcher refuses a file others can read.

   ```json
   {
     "githubToken": "...",
     "slackWebhook": "https://hooks.slack.com/..."
   }
   ```

8. `bun agents/review-watcher/main.ts check` lists anything missing.
9. Create the four labels on GitHub.
10. `bun agents/review-watcher/main.ts install` writes the LaunchAgent and prints the command that starts it. Run `install` again after `bun` moves or `PATH` changes.

## Running it

- **Log:** `~/.alliance-review-watcher/watcher.log`. Each running or paused review's state is in `~/.alliance-review-watcher/runs/`. The last review agent's log for each PR is in `~/.alliance-review-watcher/agents/`; its reviewers' and fixers' logs are in the `alliance-review-pr-<number>` worktree, which goes when the review ends.
- **Update:** `git pull`, `bun install`, then `launchctl kickstart -k gui/$(id -u)/com.alliance.review-watcher`. When the update changes the LaunchAgent that `install` writes, run `install`, `launchctl bootout gui/$(id -u)/com.alliance.review-watcher` and the start command `install` prints in place of `kickstart`, which doesn't reread it. The agents read the skill from this checkout, not from the PR's branch.
- **Restart:** a review whose agent left a result is published or reported, even after a crash, and any other review that was running starts over. One waiting for answers or CI carries on. After a crash or power loss, check for leftover agents with `pgrep -fl claude`.
- **Stop:** `launchctl bootout gui/$(id -u)/com.alliance.review-watcher`.

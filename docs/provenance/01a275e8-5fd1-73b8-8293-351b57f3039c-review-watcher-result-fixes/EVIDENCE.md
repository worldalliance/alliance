# Evidence

## launchd caps a LaunchAgent's ExitTimeOut at 60 seconds

Method, 2026-12-11, on the Mac mini, macOS 27.2.1: loaded two throwaway jobs into the `gui/<uid>` domain with `launchctl bootstrap`, each running `/bin/sleep 600`, one with `ExitTimeOut` 30 and one with 120, and read `exit timeout` from `launchctl print`. The 30-second job showed 30, the 120-second one 60. The review watcher's own plist, with `ExitTimeOut` 180, also showed 60 after a fresh bootstrap.

Apple's `launchd.plist(5)` documents `ExitTimeOut` without mentioning a cap, so this rests on the measurement alone.

## Why PR 1176's review failed

Read from `~/.alliance-review-watcher/agents/1176.jsonl` and `watcher.log` on the mini, 2026-12-14. The agent ended with outcome `stuck` and one `remaining` entry with tier `unknown`, describing round 4's findings it hadn't triaged yet. The watcher's schema accepts only `must-fix`, `should-fix` and `nit`, so it rejected the whole result and posted that the agent "stopped without a result, for example because of a usage limit or an expired login".

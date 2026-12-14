# Decisions

- **The PR comment for an unusable result names no detail; the watcher's log has it.** A read error can carry the Mac mini's local paths, and the author can't fix a malformed result anyway. The comment says nothing the run fixed was pushed, so the author knows to label the PR again.
- **The watcher still rejects a whole result with an unknown tier,** rather than dropping the bad entry and keeping the rest. Accepting part of a result would publish a summary written around a finding that then goes missing. The instructions in `watcher-run.md` remove the reason the agent reached for a made-up tier.
- **`ExitTimeOut` is 60, not 180,** since launchd applies at most 60 (`EVIDENCE.md`). A watcher installed with 180 behaves the same, so it doesn't need `install` run again.
- **Startup recovery leaves an unusable result for the next pass to report,** as it does a usable one, and restarts only a review with no result. This supersedes "an unreadable result counts as no result, so the review restarts" in `01a2668c-b39a-76f9-8a56-2b986d638167-review-watcher-concurrency/DECISIONS.md`: a restart would hide a broken result that the comment this PR adds is meant to surface.

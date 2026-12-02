# Decisions

- **How the mount tests get past the warning.** The harness's `tick` (`kora-review/test/mount-harness.ts`) presses "Continue" whenever a content warning is showing, so tests whose subject is something else need no change. A test about warnings calls `keepWarnings()` first to answer them itself; three do. Preferable to changing fixture categories or the mount options, which would test a setup the reviewer never sees. (agent decision)
- **Retry test's last assertion.** "offers to try again when the next pair doesn't load" now checks that the loaded pair's warning shows ("The next conversation is about screens and real-world play") instead of its scenario title, since the pair opens on its warning. It still shows the retried pair loaded. (agent decision)
- **Category rule test.** "warn on every hard risk, and on violence and fear" becomes a test that every category is sensitive, and the `extraWarnings` set it used is deleted as orphaned. The `description` check narrows to: no description is the empty string. (agent decision)
- **Copy left alone.** The warning body's existing typo "conservations" stays, since the requirement is the experience of 5c6ff86 exactly; fixing it is separate work. (agent decision)
- **Changelog.** Add an Unreleased line to `kora-review/CHANGELOG.md`: every category now has a content warning. (agent decision)
- **Expand-migrate-contract not needed.** `sensitive` is read only inside `kora-review`'s own engine (`src/engine/screens.ts`); no stored data, server code or installed client depends on its value. Reconstructed from existing code.
